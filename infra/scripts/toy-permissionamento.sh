#!/usr/bin/env bash

set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
CACHE="$RAIZ/infra/.cache"
SN="$CACHE/start-network"
PERM="$CACHE/Permissionamento"
SCRIPTS_PERM="$CACHE/scripts-permissionamento"

if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi

echo "== Permissionamento toy =="
echo "Este script NÃO publica nada automaticamente sem confirmação do ambiente."
echo "Ele prepara clones e mostra/usa informações úteis (como IP do validator)."
echo

# 1) Confirma que a rede toy existe
if [ ! -d "$SN" ]; then
  echo "Rede toy não encontrada em $SN. Rode antes: npm run infra:up" >&2
  exit 1
fi

# 2) Descobre o IP do validator dinamicamente (o IP do container pode mudar)
cd "$SN"
VALIDATOR_ID="$($DC ps -q validator || true)"
if [ -z "$VALIDATOR_ID" ]; then
  echo "Container do validator não está no ar. Rode: npm run infra:up" >&2
  exit 1
fi

VALIDATOR_IP="$(docker inspect -f '{{range.NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$VALIDATOR_ID" | head -n1)"
if [ -z "$VALIDATOR_IP" ]; then
  echo "Não foi possível descobrir o IP do validator." >&2
  exit 1
fi

echo "Validator container: $VALIDATOR_ID"
echo "Validator IP (RPC):  $VALIDATOR_IP"
echo "RPC endpoint (sugestão): http://$VALIDATOR_IP:8545"
echo

# 3) Clona repos necessários em infra/.cache (sem mexer fora disso)
mkdir -p "$CACHE"

if [ ! -d "$PERM" ]; then
  echo "Clonando RBBNet/Permissionamento..."
  git clone https://github.com/RBBNet/Permissionamento.git "$PERM"
else
  echo "Repo Permissionamento já existe em $PERM"
fi

if [ ! -d "$SCRIPTS_PERM" ]; then
  echo "Clonando RBBNet/scripts-permissionamento..."
  git clone https://github.com/RBBNet/scripts-permissionamento.git "$SCRIPTS_PERM"
else
  echo "Repo scripts-permissionamento já existe em $SCRIPTS_PERM"
fi