# 0007. Immich library on the SSD over NFS, databases on local-path

Status: Accepted
Date: 2026-12-06 (backfilled 2026-12-11 from #127)

## Context

Immich's photo library sat in a 15Gi local-path volume on beelink's small root disk. cube01 has a 1.8T media SSD that the nodes already mount over NFS.

## Decision

The library lives on cube01's SSD through a static NFS PersistentVolume. Postgres stays on local-path, as databases should not run on NFS.

## Alternatives

- Grow the local-path volume: beelink's root disk has little room.
- Move Postgres to NFS too: locking and fsync over NFS risk corrupting the database.

## Consequences

The library can use whatever the SSD has free. It now depends on cube01 and the NFS export being up, and it is not backed up.
