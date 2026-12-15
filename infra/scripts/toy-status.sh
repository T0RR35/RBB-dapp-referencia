#!/usr/bin/env bash
RPC="${RPC_TOY:-http://127.0.0.1:10003}"
rpc() { curl -s -X POST "$RPC" -H 'Content-Type: application/json' \
          --data "{\"jsonrpc\":\"2.0\",\"method\":\"$1\",\"params\":[],\"id\":1}"; }

hex() { echo $((16#${1#0x})); }   

CHAIN=$(rpc eth_chainId   | sed -E 's/.*"result":"([^"]+)".*/\1/')
BLOCO=$(rpc eth_blockNumber | sed -E 's/.*"result":"([^"]+)".*/\1/')
PARES=$(rpc net_peerCount  | sed -E 's/.*"result":"([^"]+)".*/\1/')

echo "chainId : $(hex "$CHAIN")   <-- copie para CHAIN_ID_TOY no .env"
echo "bloco   : $(hex "$BLOCO")"
echo "pares   : $(hex "$PARES")   (o writer deve enxergar pelo menos o boot)"
