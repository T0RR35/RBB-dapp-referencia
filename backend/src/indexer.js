const fs = require("fs");
const path = require("path");
const { provider, contratoLeitura } = require("./chain");

const ARQUIVO = path.join(__dirname, "..", "data", "cursor.json"); //guarda ate que bloco já li
const eventos = [];

function lerCursor() {
  try { return JSON.parse(fs.readFileSync(ARQUIVO, "utf8")).bloco; } catch { return 0; }
}
function salvarCursor(bloco) {
  fs.mkdirSync(path.dirname(ARQUIVO), { recursive: true });
  fs.writeFileSync(ARQUIVO, JSON.stringify({ bloco }));
}

async function varrer() {
  const ultimo = await provider.getBlockNumber();
  let de = lerCursor() + 1;
  while (de <= ultimo) {
    const ate = Math.min(de + 999, ultimo);
    const logs = await contratoLeitura.queryFilter("DocumentoRegistrado", de, ate);
    for (const l of logs) {
      eventos.push({ hash: l.args.hash, emissor: l.args.emissor, bloco: l.blockNumber, tx: l.transactionHash });
    }
    salvarCursor(ate);
    de = ate + 1;
  }
}

function iniciarIndexador(intervaloMs = 4000) {// tempo de bloco da RBB
  const tick = () => varrer().catch((e) => console.error("indexador:", e.shortMessage || e.message));
  tick();
  setInterval(tick, intervaloMs);
}

const ultimosEventos = (n) => eventos.slice(-n).reverse();

module.exports = { iniciarIndexador, ultimosEventos };
