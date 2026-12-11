# 0005. Renovate waits three days before automerging and pins image digests

Status: Accepted
Date: 2026-12-05 (backfilled 2026-12-11 from #95)

## Context

Patch and minor image and chart bumps automerge, and Argo CD syncs `main` within the hour, so a hijacked upstream tag would reach the cluster almost immediately.

## Decision

Automerged releases must be at least three days old, and releases without a timestamp fail closed. Images in chart values are pinned to `tag@digest`, and digest-only updates are off, so pins move only with version bumps.

## Alternatives

- Automerge immediately: fastest, but no time for a bad release to be noticed upstream.
- Turn automerge off: safer, but too much review for a homelab.

## Consequences

A re-pushed tag can't change what runs, and bad releases have three days to be pulled. Registries other than Docker Hub publish no release timestamps, so media images moved to Docker Hub (#123) rather than dropping the requirement; what remains on ghcr or OCI charts waits on the Dependency Dashboard for a manual unpend, and fixes in a re-pushed tag wait for the next release.
