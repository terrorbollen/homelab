# 0001. Argo CD auto-syncs without prune or self-heal

Status: Accepted
Date: 2026-10-25 (backfilled 2026-12-11 from 7e06c26)

## Context

Argo CD took over releases that had been installed by hand. The cluster is also a place to learn and try things: live edits with `kubectl` or `helm` are part of building something new.

## Decision

`root` and the apps sync `main` automatically, but with `prune` and `selfHeal` off.

## Alternatives

- Full auto-sync with prune and self-heal: every experiment in the cluster is reverted within minutes, and a mistake in git deletes live resources.
- Manual sync: merged changes wait until someone clicks sync.

## Consequences

Merges reach the cluster on their own, and live edits stick until `main` moves again (the dashboard's branch-preview loop relies on this). Resources removed from git must be deleted by hand, and drift is only visible as OutOfSync. `grafana-dashboards` is the exception and prunes and self-heals.

Revisit when: the cluster stops being a playground and drift matters more than experimenting.
