#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME=finances
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pushd "$PROJECT_DIR" > /dev/null

docker compose down --timeout 5 -v --remove-orphans || true

docker compose kill 2>/dev/null || true
docker compose rm -f 2>/dev/null || true

# Delete the app images to force a fresh build next time
docker images "localhost/${PROJECT_NAME}*" -a -q | xargs -r docker rmi -f
docker image prune -f --filter "label=com.docker.compose.project=${PROJECT_NAME}"

popd > /dev/null
