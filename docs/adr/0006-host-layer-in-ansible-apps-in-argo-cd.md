# 0006. Host layer in Ansible, apps in Argo CD

Status: Accepted
Date: 2026-12-06 (backfilled 2026-12-11 from #129)

## Context

The nodes were set up by hand and had drifted apart. Anything needed to fix a broken cluster can't depend on that cluster running.

## Decision

The host layer (OS baseline, SSH, disks and NFS, k3s itself and remote access) is managed by Ansible playbooks in `ansible/`, see `docs/ansible.md`. Everything that runs as a Kubernetes workload is managed by Argo CD from `argocd/` and `charts/`.

## Alternatives

- Manage the hosts from inside the cluster (privileged DaemonSets, in-cluster operators): breaks exactly when the cluster is down.
- Keep doing host setup by hand: drift, and no record of what was done.

## Consequences

The cluster can be rebuilt from Ansible plus git, and host changes are reviewable. Playbooks run from a laptop (beelink needs `-K`), not continuously, so hosts can drift again between runs.
