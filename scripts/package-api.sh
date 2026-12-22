#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT
mkdir -p "$staging/scripts" "$staging/stubs/api/ai/certs" "$staging/src" artifacts
cp deploy/package.json deploy/package-lock.json server.js "$staging/"
cp scripts/add-admin.js scripts/invite-admin.js scripts/check-gigachat.js "$staging/scripts/"
for file in stubs/api/*.js stubs/api/*/*.js; do
  case "$file" in
    stubs/api/ai/llm.js|stubs/api/db/sqlite-compat.js) continue ;;
  esac
  mkdir -p "$staging/$(dirname "$file")"
  cp "$file" "$staging/$file"
done
mkdir -p "$staging/src/features"
for file in src/features/*/server.cjs; do
  [ -f "$file" ] || continue
  mkdir -p "$staging/$(dirname "$file")"
  cp "$file" "$staging/$file"
done
cp stubs/api/ai/certs/russian-trusted-root-ca.pem "$staging/stubs/api/ai/certs/"
mkdir -p "$staging/src/features/catalog/data"
cp src/features/catalog/data/aura-*.json src/features/catalog/data/aura-sample-rooms.cjs "$staging/src/features/catalog/data/"
tar -czf artifacts/aurahotels-api.tar.gz -C "$staging" .
