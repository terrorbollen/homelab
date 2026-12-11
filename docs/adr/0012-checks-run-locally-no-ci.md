# 0012. Checks run locally through mise, no CI or pre-commit hooks

Status: Accepted
Date: 2026-12-06 (backfilled 2026-12-11 from #129)

## Context

The repo had no checks apart from Renovate. Formatting, chart rendering, manifest validation, ansible-lint and gitleaks were run ad hoc, if at all.

## Decision

`mise run fmt` and `mise run lint` hold every check, and CLAUDE.md tells agents to run them before committing. No pre-commit hooks and no CI for now.

## Alternatives

- Pre-commit hooks (hk, lefthook): not wanted; running the checks before committing is enough.
- A GitHub Actions workflow running `mise run lint` on every PR, with `ignoreTests` removed from Renovate so automerge waits for it: small, deferred.
- argocd-diff-preview to comment rendered diffs on PRs: more moving parts, deferred.

## Consequences

Checks are one command and need no secrets, but nothing enforces them. Renovate automerges with `ignoreTests`, so a broken chart bump can still reach `main` and Argo CD.

Revisit when: a broken automerged bump reaches the cluster, or reviewing Helm bumps becomes a chore.
