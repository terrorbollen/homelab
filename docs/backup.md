# Backups

The `backup` chart runs a nightly CronJob (03:00, on beelink, the k3s server)
that encrypts these files with [age](https://age-encryption.org) and uploads
them to the R2 bucket `homelab-backup` under `cluster/<date>/`, keeping 14
days:

| File                           | Contents                                                                   |
| ------------------------------ | -------------------------------------------------------------------------- |
| `state.db.gz.age`              | the k3s SQLite database: every object, including every Secret in plaintext |
| `token.age`                    | the k3s server token, which encrypts bootstrap data inside `state.db`      |
| `sealed-secrets-keys.yaml.age` | the private keys that decrypt every SealedSecret in this repo              |
| `configs.tar.gz.age`           | `/mnt/ssd/media/configs` without logs, cover art and Emby's metadata       |

Terraform state for all roots lives in the same bucket under `tfstate/`.

## Encryption

The job encrypts to the age public key in `charts/backup/values.yaml`
(`ageRecipient`). The matching private key exists only in Bitwarden, as the
note **`homelab backup age key`**. Neither the cluster nor R2 can
decrypt a backup, so a leaked R2 credential, Cloudflare account or cluster
exposes nothing from it. **If that note is lost, every backup is
unreadable.**

Plaintext never leaves the pod: everything is streamed through age into the
upload folder, except the SQLite copy, which `.backup` has to write to disk
first and is deleted once encrypted.

The job's tools (sqlite, rclone, kubectl, age) come from
`ghcr.io/terrorbollen/backup`, built from `charts/backup/image` by
`.github/workflows/backup-image.yml` and tagged with its Alpine version.
Renovate bumps Alpine in the Dockerfile, the weekly workflow run builds the
new tag, and Renovate then bumps the digest-pinned image in `values.yaml`.
The weekly run skips a tag that already exists, so fixes to the Alpine
packages themselves (age, rclone, kubectl, sqlite) only arrive with the next
Alpine release. To rebuild an existing tag sooner (e.g. for a package fix or
after changing the package list), run the workflow by hand and update the
digest yourself.

### Rotating the key

```sh
age-keygen -o key.txt   # save key.txt in Bitwarden, then delete it
```

Put the printed public key in `ageRecipient` and merge. Keep the old key
until the last backup made with it is 14 days old.

## Checking a backup

The dashboard shows when the last good backup finished, its size and how
full the bucket is (see `charts/dashboard/README.md`). After uploading, the
job writes `rclone size --json` of that night's folder and of the whole
bucket to its termination message, so the dashboard reads them from the
pod's status and never needs R2 credentials. That step is best-effort: if
R2 can't be listed just then, the run still succeeds, without sizes.

Before uploading anything, the job fails if the k3s database is missing
(sqlite3 would otherwise back up an empty one it creates), if no
sealed-secrets keys match, or if the configs folder is empty. A run that
fails this way uploads nothing and deletes no old backups.

`.mise.toml` pins age, the Bitwarden CLI and yq.

```sh
mise install
source ~/.r2-homelab
bw login   # or bw unlock
scripts/verify-backup.sh <(bw get notes "homelab backup age key") 2026-12-11
```

It downloads that night's backup, decrypts it into a temp dir that is
deleted on exit, and prints the database's tables and Secret count, the
token's size, the sealed-secrets key names and the apps in the configs
archive.

## Restore

You need the Bitwarden note and access to the bucket. If the R2 keys in
`~/.r2-homelab` are gone, log in to Cloudflare and create an R2 API token
for the bucket.

Download and decrypt a dated folder:

```sh
source ~/.r2-homelab
aws s3 cp --recursive s3://homelab-backup/cluster/<date>/ restore/
cd restore
(umask 077; bw get notes "homelab backup age key" > key.txt)
for f in *.age; do age -d -i key.txt -o "${f%.age}" "$f"; done
rm key.txt *.age
```

These files hold every secret in the cluster: copy them only to the node
being restored and delete them afterwards.

**Same node (bad upgrade, corrupt database):**

```sh
systemctl stop k3s
gunzip -c state.db.gz > /var/lib/rancher/k3s/server/db/state.db
rm -f /var/lib/rancher/k3s/server/db/state.db-{wal,shm}
cp token /var/lib/rancher/k3s/server/token
systemctl start k3s
```

**New cluster:** install k3s, then restore the keys before Sealed Secrets
starts so it can decrypt what Argo syncs:

```sh
kubectl apply -f sealed-secrets-keys.yaml
# install Argo CD and apply argocd/apps; restart sealed-secrets if it was running
```

**App configs:** stop the app, then extract its folder from
`configs.tar.gz` into `/mnt/ssd/media/configs`.

## Proposal: encrypt Secrets at rest in k3s

Not done yet. k3s stores Secrets unencrypted in `state.db`, so anyone with
root on beelink, or a copy of the database file, can read every Secret.
`secrets-encryption` makes the API server encrypt them with a key in
`/var/lib/rancher/k3s/server/cred/encryption-config.json`.

**Prerequisite:** enabling it on an existing cluster needs k3s
v1.33.10+k3s1 or later; beelink runs v1.32.6+k3s1, so upgrade k3s first
(one minor version at a time: 1.33, then the target).

**Steps** (root on beelink, one k3s restart each in steps 3 and 5):

1. `k3s secrets-encrypt status` shows `Disabled, no configuration file found`.
2. `k3s secrets-encrypt enable`
3. Add `secrets-encryption: true` to `/etc/rancher/k3s/config.yaml` and
   `systemctl restart k3s`. Status: `Disabled`, stage `start`.
4. `k3s secrets-encrypt rotate-keys`, which also re-encrypts existing Secrets.
5. `systemctl restart k3s`. Status: `Enabled`, stage `reencrypt_finished`.

**What it changes for backups:** a `state.db` restore then also needs the
encryption key. k3s keeps a copy in the database's bootstrap data,
encrypted with the token, but the backup should not depend on that: add
`encrypt encryption-config.json.age < /k3s/cred/encryption-config.json` to
the job, and restore the file to `server/cred/` alongside the token before
starting k3s. Without it the Secrets in a restored database cannot be
read. Every later `rotate-keys` changes the key, so only restore a
`state.db` with the `encryption-config.json` from the same night.
