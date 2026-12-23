const path = require("path");
const fs = require("fs");

const RAIZ = path.join(__dirname, "..", "..", "..");
require("dotenv").config({ path: path.join(RAIZ, ".env") });

function lerJson(relativo) {
  const caminho = path.join(RAIZ, relativo);
  if (!fs.existsSync(caminho)) {
    throw new Error(`Não encontrei ${relativo}. Rode antes: npm run contratos:deploy:v2:toy`);
  }
  return JSON.parse(fs.readFileSync(caminho, "utf8"));
}

function carregarConfig() {
  return {
    porta: Number(process.env.PORT_BACK || 3000),
    rpc: process.env.RPC_TOY || "http://127.0.0.1:10003",
    chainId: Number(process.env.CHAIN_ID_TOY || 648629),
    privateKey: process.env.PRIVATE_KEY || "",
    apiKey: process.env.API_KEY || "",
    origemFront: process.env.ORIGEM_FRONT || "http://localhost:5173",
    deploy: lerJson("packages/shared/deployments/toy.v2.json"),
    abi: lerJson("packages/shared/abi/RegistroDocumentosV2.json"),
    pastaDados: path.join(RAIZ, "backend", "data"),
    silencioso: false,
  };
}

module.exports = { carregarConfig };
