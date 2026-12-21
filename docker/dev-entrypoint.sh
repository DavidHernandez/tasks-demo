#!/bin/sh
# Installs dependencies into the node_modules volumes when the lockfile has changed since
# the last install, then runs the given command.
set -eu

cd /app
hash_file=node_modules/.package-lock.sha256
current=$(sha256sum package-lock.json | cut -d' ' -f1)

if [ ! -f "$hash_file" ] || [ "$(cat "$hash_file")" != "$current" ]; then
  echo "dev-entrypoint: package-lock.json changed, running npm ci..."
  npm ci --no-audit --no-fund
  echo "$current" > "$hash_file"
fi

exec "$@"
