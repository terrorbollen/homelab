# Media Server

Hand-rolled chart for the media stack: Emby, Jellyfin, Seerr, Sonarr, Radarr,
Prowlarr, Bazarr and Transmission. Deployed by Argo CD from
`argocd/apps/media.yaml` as release `media` in namespace `media`.

Transmission and Prowlarr share the `media-vpn` pod with a gluetun
sidecar, so all their traffic goes through the Mullvad WireGuard tunnel
(`wg-secret`). If the tunnel drops, gluetun's firewall blocks their traffic.

`values.yaml` only holds images (tracked by Renovate) and resources. Ports,
mounts and paths are fixed in `templates/` because they mirror the on-disk
layout of the `media-ssd` volume (see `templates/storage.yaml`).

All web UIs sit behind `media.192.168.0.36.nip.io/<app>` (Emby on `/`), Seerr
on `seerr.192.168.0.36.nip.io`. Emby and Jellyfin are exposed publicly via
the Cloudflare tunnel (`terraform/cloudflare`), straight to their Services.

`terraform/{sonarr,radarr,prowlarr}/` configure each app through its API, one
Terraform root and state per app. The exception is Radarr's HD-1080p profile
and all custom formats: Recyclarr (config in `recyclarr/`) syncs those from
the TRaSH Guides daily. Preview a config change with
`kubectl -n media exec deploy/media-recyclarr -- recyclarr sync --preview`.
