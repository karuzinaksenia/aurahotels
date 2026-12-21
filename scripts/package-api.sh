#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT
mkdir -p "$staging/scripts" "$staging/stubs/api/certs" "$staging/src" artifacts
cp deploy/package.json deploy/package-lock.json server.js "$staging/"
cp scripts/add-admin.js scripts/invite-admin.js scripts/check-gigachat.js "$staging/scripts/"
for file in stubs/api/*.js; do
  case "$file" in
    stubs/api/llm.js|stubs/api/sqlite-compat.js) continue ;;
  esac
  cp "$file" "$staging/stubs/api/"
done
mkdir -p "$staging/src/features"
for file in src/features/*/server.cjs; do
  [ -f "$file" ] || continue
  mkdir -p "$staging/$(dirname "$file")"
  cp "$file" "$staging/$file"
done
cp stubs/api/certs/russian-trusted-root-ca.pem "$staging/stubs/api/certs/"
cp src/aura-cities.json src/aura-amenity-groups.json src/aura-hotels-*.json src/aura-sample-rooms.cjs "$staging/src/"
tar -czf artifacts/aurahotels-api.tar.gz -C "$staging" .
