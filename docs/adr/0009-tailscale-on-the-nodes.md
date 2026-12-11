# 0009. Run Tailscale on each node, not in the cluster

Status: Accepted
Date: 2026-12-11 (backfilled 2026-12-11 from PR #135)

## Context

Remote access went through the Tailscale operator's in-cluster subnet router. After a power cut, or with beelink (the only control plane) down, no pods start, so remote access is gone exactly when it's needed to fix things.

## Decision

Each node runs Tailscale from `ansible/tailscale.yml`, joins as `tag:node` and advertises only its own LAN IP. The policy in `terraform/tailscale` auto-approves those routes. The nodes leave DNS and accepted routes alone so pods behave as before, keep OpenSSH instead of Tailscale SSH, and update Tailscale themselves.

## Alternatives

- Keep only the in-cluster subnet router: fails whenever the cluster does.
- Keep the in-cluster router as a fallback: it only works while the cluster is up, when the nodes' own Tailscale works too, and it costs an operator and an OAuth client.
- One node routes the whole LAN: one point of failure, and it exposes the home router's admin page.
- Tailscale SSH: login would then hinge on the tailnet policy rather than the keys `ssh.yml` manages.

## Consequences

SSH and Traefik stay reachable while Kubernetes is down, in line with [0006](0006-host-layer-in-ansible-apps-in-argo-cd.md). Each node took over as the primary route to its own IP as soon as it joined, after which the Tailscale operator and its subnet router were removed. Nothing in the cluster depends on Tailscale any more, so there is no in-cluster fallback: a node whose Tailscale is down is reachable only by jumping through another node over the LAN. A new or reinstalled node needs a fresh auth key to join.
