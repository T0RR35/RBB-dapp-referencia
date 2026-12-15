# mostra chainId, bloco atual e quantos pares o writer enxerga
$rpc = if ($env:RPC_TOY) { $env:RPC_TOY } else { "http://127.0.0.1:10003" }

function Chamar($metodo) {
  # monta o JSON-RPC e devolve só o campo result
  $corpo = @{ jsonrpc = "2.0"; method = $metodo; params = @(); id = 1 } | ConvertTo-Json -Compress
  (Invoke-RestMethod -Method Post -Uri $rpc -ContentType "application/json" -Body $corpo).result
}
function Decimal($hex) { [Convert]::ToInt64($hex, 16) }  

"chainId : $(Decimal (Chamar 'eth_chainId'))   <-- copie para CHAIN_ID_TOY no .env"
"bloco   : $(Decimal (Chamar 'eth_blockNumber'))"
"pares   : $(Decimal (Chamar 'net_peerCount'))   (o writer deve enxergar pelo menos o boot)"
