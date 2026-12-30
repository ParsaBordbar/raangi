#!/bin/sh
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="${RAANGI_PM2_NAME:-raangi-server}"

if command -v bun >/dev/null 2>&1; then
  INSTALL_CMD="bun install"
  RUN_CMD="bun run"
else
  INSTALL_CMD="npm install"
  RUN_CMD="npm run"
fi

echo "┌── Deploy server"
cd "$ROOT/server"

echo "├── Installing deps ($INSTALL_CMD)..."
HUSKY=0 $INSTALL_CMD

echo "├── Building (tsc, fails deploy on type error)..."
$RUN_CMD build

# db.service.ts runs idempotent migrations (avatar column, oauth_accounts)
# on boot, and seeds the database on first run — restart is all it takes.
if pm2 describe "$APP" >/dev/null 2>&1; then
  echo "├── pm2 process '$APP' exists -> restart"
  pm2 restart "$APP" --update-env
else
  echo "├── pm2 process '$APP' missing -> start (dist/server.js)"
  NODE_ENV=production pm2 start dist/server.js --name "$APP" --cwd "$ROOT/server"
fi

pm2 save
echo "└── Server deployed ✅"
