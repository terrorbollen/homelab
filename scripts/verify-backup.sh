#!/usr/bin/env bash
# Downloads one night's encrypted backup from R2, decrypts it into a temp
# dir that is deleted on exit, and sanity-checks each file without printing
# any secret. See docs/backup.md.
#
#   source ~/.r2-homelab
#   scripts/verify-backup.sh <(bw get notes "homelab backup age key") [YYYY-MM-DD]
set -euo pipefail

: "${AWS_ENDPOINT_URL_S3:?source ~/.r2-homelab first}"
# Read once: a <(...) identity is a pipe and age needs it per file.
key=$(cat "$1")
date=${2:-$(date +%F)}
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT

aws s3 cp --recursive --only-show-errors --exclude "*" --include "*.age" \
  "s3://homelab-backup/cluster/$date/" "$dir"
decrypt() { age -d -i <(printf '%s\n' "$key") -o "$dir/$1" "$dir/$1.age"; }

decrypt state.db.gz
gunzip "$dir/state.db.gz"
echo "state.db tables: $(sqlite3 "$dir/state.db" .tables)"
echo "state.db secrets: $(sqlite3 "$dir/state.db" "select count(distinct name) from kine where name like '/registry/secrets/%'")"

decrypt token
echo "token: $(wc -c < "$dir/token" | tr -d ' ') bytes"

decrypt sealed-secrets-keys.yaml
echo "sealed-secrets keys: $(yq '[.items[].metadata.name] | join(" ")' "$dir/sealed-secrets-keys.yaml")"

decrypt configs.tar.gz
echo "configs: $(tar -tzf "$dir/configs.tar.gz" | awk -F/ 'NF > 2 { print $2 }' | sort -u | tr '\n' ' ')"
