#!/usr/bin/env bash
set -euo pipefail

PROJECT_USERNAME=ddc
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

pushd "$PROJECT_DIR" > /dev/null

# update project
sudo chown -R "$PROJECT_USERNAME":"$PROJECT_USERNAME" "$PROJECT_DIR"
git fetch --all
git reset --hard origin/main

# change perms
sudo find "$PROJECT_DIR" -type d -exec chmod 755 {} +
sudo find "$PROJECT_DIR" -type f ! -name .env ! -name .env.prod ! -name finances_ca.key -exec chmod 644 {} +
chmod 600 "$PROJECT_DIR/.env"
if [ -f "$PROJECT_DIR/.env.prod" ]; then chmod 600 "$PROJECT_DIR/.env.prod"; fi
if [ -f "$PROJECT_DIR/certs/finances_ca.key" ]; then chmod 600 "$PROJECT_DIR/certs/finances_ca.key"; fi
chmod 755 "$PROJECT_DIR/utilities"/*.sh

# fix nginx logs dir ownership (nginx container runs as UID 101)
sudo chown -RH 101:101 "$PROJECT_DIR/frontend/logs"

# fix backend logs dir ownership (backend container runs as UID 65534/nobody)
sudo chown -RH 65534:65534 "$PROJECT_DIR/backend/logs"

popd > /dev/null
