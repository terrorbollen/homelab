# 0003. Public traffic only through the Cloudflare tunnel

Status: Accepted
Date: 2026-11-01 (backfilled 2026-12-11 from 76daaff, e749499, 96f92e0)

## Context

A few apps (portfolio, Jellyfin, Emby) must be reachable from the internet. The portfolio also had a LoadBalancer and Traefik ingress with a Let's Encrypt certificate whose HTTP-01 challenge could never reach the cluster.

## Decision

Public apps are served only through the remote-managed Cloudflare tunnel, which goes straight to their ClusterIP services. TLS ends at Cloudflare's edge. Nothing is port-forwarded on the router, and Traefik serves only the LAN.

## Alternatives

- Port-forward 443 to Traefik with cert-manager certificates: opens the home IP and the cluster to the internet directly.

## Consequences

No inbound ports at home, and Cloudflare's WAF (home-IP allowlist for media apps, login rate limits) sits in front of public hosts, managed in `terraform/cloudflare`. Cloudflare sees the traffic in plaintext, and cert-manager's HTTP-01 issuer can't work for these hosts.
