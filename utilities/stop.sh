#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pushd "$PROJECT_DIR" > /dev/null

docker compose down

# Delete the app images to force a fresh build next time
docker images 'localhost/finances*' -a -q | xargs -r docker rmi -f

popd > /dev/null
