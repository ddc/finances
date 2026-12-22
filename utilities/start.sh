#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pushd "$PROJECT_DIR" > /dev/null

docker compose down
docker volume rm -f finances_static_files > /dev/null

docker compose up -d --build --force-recreate

popd > /dev/null
