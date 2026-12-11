# 0002. No SSO for LAN and Tailscale-only apps

Status: Accepted
Date: 2026-11-01 (backfilled 2026-12-11)

## Context

Most apps are only reachable on the home LAN or over Tailscale. SSO (Authelia, Authentik, oauth2-proxy) would add a login layer in front of them.

## Decision

No SSO or extra auth proxy for apps that are only on the LAN or the tailnet; the network boundary is the control. Each app keeps its own login.

## Alternatives

- SSO in front of every app: one more critical service to run and keep up, for no real gain while access is limited to the LAN and tailnet.

## Consequences

Fewer moving parts and no single login service that locks you out of everything. Apps with weak or no logins rely entirely on the network boundary.

Revisit when: an app is exposed publicly, e.g. through the Cloudflare tunnel ([0003](0003-public-traffic-only-through-cloudflare-tunnel.md)).
