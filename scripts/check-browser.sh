#!/usr/bin/env bash
set -eu
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/client >/dev/null 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:4173/ >/dev/null
kill -0 "$server"
node scripts/smoke.mjs
