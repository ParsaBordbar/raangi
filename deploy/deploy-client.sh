#!/bin/sh
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WWW="${RAANGI_WWW:-/var/www/raangi-client}"

if command -v bun >/dev/null 2>&1; then
  INSTALL_CMD="bun install"
  RUN_CMD="bun run"
else
  INSTALL_CMD="npm install"
  RUN_CMD="npm run"
fi

echo "┌── Deploy client"
cd "$ROOT/client"

echo "├── Installing deps ($INSTALL_CMD)..."
HUSKY=0 $INSTALL_CMD

echo "├── Building (tsc --noEmit + vite build)..."
$RUN_CMD build

echo "├── Built. Syncing dist -> $WWW"
mkdir -p "$WWW"

if command -v rsync >/dev/null 2>&1; then
  # Hashed chunks from the previous build stay for a week: a browser or CDN
  # still holding an old route would 404 on them. The production server also
  # serves ../client/dist directly, so this sync only feeds nginx if used.
  rsync -a --delete --exclude 'assets/' dist/ "$WWW/"
  rsync -a dist/assets/ "$WWW/assets/"
  find "$WWW/assets" -type f -mtime +7 -delete 2>/dev/null || true
else
  cp -r dist/. "$WWW/"
fi

echo "└── Client deployed ✅"
