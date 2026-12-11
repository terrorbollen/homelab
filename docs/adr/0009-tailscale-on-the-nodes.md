# 0009. Run Tailscale on each node, not only in the cluster

Status: Accepted
Date: 2026-12-11 (backfilled 2026-12-11 from branch isak/host-tailscale)

## Context

Remote access went through the Tailscale operator's in-cluster subnet router. After a power cut, or with beelink (the only control plane) down, no pods start, so remote access is gone exactly when it's needed to fix things.

## Decision

Each node runs Tailscale from `ansible/tailscale.yml`, joins as `tag:node` and advertises only its own LAN IP. The policy in `terraform/tailscale` auto-approves those routes. The nodes leave DNS and accepted routes alone so pods behave as before, keep OpenSSH instead of Tailscale SSH, and update Tailscale themselves.

## Alternatives

- Keep only the in-cluster subnet router: fails whenever the cluster does.
- One node routes the whole LAN: one point of failure, and it exposes the home router's admin page.
- Tailscale SSH: login would then hinge on the tailnet policy rather than the keys `ssh.yml` manages.

## Consequences

SSH and Traefik stay reachable while Kubernetes is down, in line with [0006](0006-host-layer-in-ansible-apps-in-argo-cd.md). Each node took over as the primary route to its own IP as soon as it joined; the in-cluster router still advertises the same routes, but only as standby. Removing it and the Tailscale operator is pending. A new or reinstalled node needs a fresh auth key to join.
