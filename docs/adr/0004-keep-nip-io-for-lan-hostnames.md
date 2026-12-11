# 0004. Keep nip.io for LAN hostnames

Status: Accepted
Date: 2026-12-11 (backfilled 2026-12-11)

## Context

LAN apps need hostnames that resolve to Traefik on beelink. They use `*.192.168.0.36.nip.io` over plain HTTP, which needs no DNS setup or certificates.

## Decision

Keep nip.io and plain HTTP for LAN apps for now.

## Alternatives

- Own domain with a wildcard record and a wildcard certificate from cert-manager using DNS-01 on Cloudflare: real names and HTTPS on the LAN and over Tailscale, TVs included. The preferred replacement, deferred as a separate project.
- Tailscale names (`*.ts.net`): HTTPS too, but brings back the Tailscale operator with a proxy per app, and only devices signed into Tailscale can open them, so no TVs or guests.

## Consequences

Nothing to run or renew, but LAN traffic is unencrypted, hostnames embed beelink's IP, and resolving them depends on nip.io being up.

Revisit when: an app needs HTTPS on the LAN (browser APIs, secure cookies), or beelink's IP changes.
