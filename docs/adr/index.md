# Architecture decision records

One file per decision, numbered in order. Copy [`template.md`](template.md) for a new one and add a row here.

| ADR                                                            | Decision                                                      | Status   |
| -------------------------------------------------------------- | ------------------------------------------------------------- | -------- |
| [0001](0001-argo-auto-sync-without-prune-or-self-heal.md)      | Argo CD auto-syncs without prune or self-heal                 | Accepted |
| [0002](0002-no-sso-for-internal-apps.md)                       | No SSO for LAN and Tailscale-only apps                        | Accepted |
| [0003](0003-public-traffic-only-through-cloudflare-tunnel.md)  | Public traffic only through the Cloudflare tunnel             | Accepted |
| [0004](0004-keep-nip-io-for-lan-hostnames.md)                  | Keep nip.io for LAN hostnames                                 | Accepted |
| [0005](0005-renovate-release-age-and-digest-pins.md)           | Renovate waits three days before automerging and pins digests | Accepted |
| [0006](0006-host-layer-in-ansible-apps-in-argo-cd.md)          | Host layer in Ansible, apps in Argo CD                        | Accepted |
| [0007](0007-immich-library-on-ssd-databases-on-local-path.md)  | Immich library on the SSD over NFS, databases on local-path   | Accepted |
| [0008](0008-encrypt-backups-with-age-key-only-in-bitwarden.md) | Encrypt backups with age, private key only in Bitwarden       | Accepted |
| [0009](0009-tailscale-on-the-nodes.md)                         | Run Tailscale on each node, not in the cluster                | Accepted |
| [0010](0010-single-control-plane-on-beelink.md)                | Single control plane on beelink, backed up nightly            | Accepted |
| [0011](0011-k3s-upgrades-through-ansible.md)                   | Upgrade k3s through an Ansible playbook                       | Accepted |
| [0012](0012-checks-run-locally-no-ci.md)                       | Checks run locally through mise, no CI or pre-commit hooks    | Accepted |
| [0013](0013-nodes-recover-from-power-cuts-unattended.md)       | Nodes boot unattended; watchdog armed on a supervised reboot  | Accepted |
| [0014](0014-descheduler-rebalances-by-actual-memory.md)        | The descheduler rebalances pods by actual memory use          | Accepted |
