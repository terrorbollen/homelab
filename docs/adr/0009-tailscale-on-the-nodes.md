# 0009. Run Tailscale on each node, not only in the cluster

Status: Accepted
Date: 2026-12-11 (backfilled 2026-12-11 from branch isak/host-tailscale)

## Context

Remote access went through the Tailscale operator's in-cluster subnet router. After a power cut, or with beelink (the only control plane) down, no pods start, so remote access is gone exactly when it's needed to fix things.

## Decision

Each node runs Tailscale from `ansible/tailscale.yml`, joins as `tag:node` and advertises only its own LAN IP. The policy in `terraform/tailscale` auto-approves those routes. The nodes leave DNS and accepted routes alone so pods behave as before.

## Alternatives

- Keep only the in-cluster subnet router: fails whenever the cluster does.

## Consequences

SSH and Traefik stay reachable while Kubernetes is down, in line with [0006](0006-host-layer-in-ansible-apps-in-argo-cd.md). For now the in-cluster router also advertises the node routes, so the two act as failover. Each node is one more tailnet device to approve and keep updated.
