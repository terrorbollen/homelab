# 0010. Single control plane on beelink, backed up nightly

Status: Accepted
Date: 2026-12-11

## Context

beelink is the only k3s server, using SQLite. HA would need three servers on embedded etcd. cube01 and cube02 boot from microSD cards, which etcd's constant writes would wear out. Control planes in other places over WAN would risk losing quorum.

## Decision

Keep a single control plane on beelink. Its database, token and sealed-secrets keys are backed up nightly to R2 ([0008](0008-encrypt-backups-with-age-key-only-in-bitwarden.md), `docs/backup.md`).

## Alternatives

- Three-server HA with embedded etcd on the cubes: wears out the SD cards, and cube02 (a 4GB Pi 4) has little memory to spare.
- Two servers: etcd needs a majority, so losing either one stops the cluster, which is worse than one.
- Remote servers on a free cloud tier: etcd wants low latency, and when the home internet drops the local cluster can lose quorum.

## Consequences

When beelink is down, the API is down and nothing reschedules. Pods that are already running keep running only while their node stays up: after a power cut or any reboot, no pods start anywhere until beelink is back. That's why access to the nodes lives outside the cluster ([0009](0009-tailscale-on-the-nodes.md)). Recovery means a restore from the nightly backup, losing up to a day of cluster state.

Revisit when: the cubes boot from SSD or a third node with proper storage joins.
