#!/usr/bin/env bash

set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
SN="$RAIZ/infra/.cache/start-network"
if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi
[ -d "$SN" ] || { echo "Nada para parar."; exit 0; }
cd "$SN" && $DC down
if [ "${1:-}" = "--limpar" ]; then
  cd "$RAIZ" && rm -rf infra/.cache
  echo "Rede apagada. Lembre de usar 'ignition deploy --reset' no proximo deploy."
fi
