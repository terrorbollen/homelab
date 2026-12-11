# Tools for the nightly backup job, baked in so the job installs nothing at
# runtime. The image is tagged with this Alpine version (see
# .github/workflows/backup-image.yml), so a Renovate bump here yields a new tag.
FROM alpine:3.25.0@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc

RUN apk add --no-cache age kubectl rclone sqlite
