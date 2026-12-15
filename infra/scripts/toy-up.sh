#!/usr/bin/env bash
# sobe a rede toy da RBB (validator + boot + writer) em Docker
set -euo pipefail 

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"          
source "$RAIZ/infra/versions.env"                     
CACHE="$RAIZ/infra/.cache"
SN="$CACHE/start-network"                             

if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi

# baixa as ferramentas da RBB na versão fixada (uma vez so)
if [ ! -d "$SN" ]; then
  mkdir -p "$CACHE"
  git clone https://github.com/RBBNet/start-network.git "$SN"
  git -C "$SN" checkout "$START_NETWORK_REF"
fi
cd "$SN"

# configuração inicial 
if [ ! -f .toy-configurado ]; then
  ./rbb-cli node create validator,boot,writer

  ./rbb-cli config set nodes.validator.ports+=[\"10001:8545\"]
  ./rbb-cli config set nodes.boot.ports+=[\"10002:8545\"]
  ./rbb-cli config set nodes.writer.ports+=[\"10003:8545\"]

  ./rbb-cli genesis create --validators validator

  ./rbb-cli config set nodes.validator.environment.BESU_DISCOVERY_ENABLED=false
  ./rbb-cli config set nodes.writer.environment.BESU_DISCOVERY_ENABLED=false

  PUB_BOOT="$(tr -d '\n' < .env.configs/nodes/boot/key.pub | sed 's/^0x//')"
  for NO in validator writer; do
    mkdir -p "volumes/$NO"
    printf '[\n  "enode://%s@boot:30303"\n]\n' "$PUB_BOOT" > "volumes/$NO/static-nodes.json"
  done

  touch .toy-configurado
fi

./rbb-cli config render-templates
$DC up -d

echo "Aguardando o writer (http://127.0.0.1:10003)..."
for i in $(seq 1 30); do
  if curl -s -X POST http://127.0.0.1:10003 -H 'Content-Type: application/json' \
       --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' | grep -q result; then
    echo "Writer respondendo."
    bash "$RAIZ/infra/scripts/toy-status.sh"
    exit 0
  fi
  sleep 2
done
echo "O writer nao respondeu. Veja: cd $SN && $DC logs -f" >&2
exit 1
