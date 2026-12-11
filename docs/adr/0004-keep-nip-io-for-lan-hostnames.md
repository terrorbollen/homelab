# 0004. Keep nip.io for LAN hostnames

Status: Accepted
Date: 2026-11-01 (backfilled 2026-12-11 from e749499)

## Context

LAN apps need hostnames that resolve to Traefik on beelink. They use `*.192.168.0.36.nip.io` over plain HTTP, which needs no DNS setup or certificates.

## Decision

Keep nip.io and plain HTTP for LAN apps for now.

## Alternatives

- Own domain with a wildcard certificate from cert-manager using DNS-01 on Cloudflare: real names and HTTPS on the LAN, but more to set up and a Cloudflare token in the cluster. Deferred, not rejected.
- Tailscale HTTPS for LAN apps: also deferred.

## Consequences

Nothing to run or renew, but LAN traffic is unencrypted, hostnames embed beelink's IP, and resolving them depends on nip.io being up.

Revisit when: an app needs HTTPS on the LAN (browser APIs, secure cookies), or beelink's IP changes.
