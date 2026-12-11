# 0008. Encrypt backups with age, private key only in Bitwarden

Status: Accepted
Date: 2026-12-11 (backfilled 2026-12-11 from #130)

## Context

The nightly backup ([#86](https://github.com/terrorbollen/homelab/pull/86)) uploads the k3s database (every Secret in plaintext), the server token and the sealed-secrets keys to R2. Uploaded as-is, a leaked R2 key or Cloudflare account would expose the whole cluster.

## Decision

The job encrypts each file with age to a public key in the chart's values before upload. The private key lives only in Bitwarden, so the cluster, the repo and agents can't decrypt a backup. Restore is in `docs/backup.md`.

## Alternatives

- Plain uploads, relying on R2 access control: one leaked token exposes everything.
- R2's server-side encryption only: protects against Cloudflare's disks, not against a leaked R2 or Cloudflare credential.

## Consequences

The bucket is safe to leak. Restoring requires access to Bitwarden, and losing that key makes every backup useless. Partly chosen to learn age; it may be more than a homelab needs.
