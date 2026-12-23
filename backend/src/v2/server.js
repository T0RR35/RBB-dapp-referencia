const path = require("path");
const { carregarConfig } = require("./config");
const { criarContratos, OVERRIDES } = require("./contrato");
const { criarIndice } = require("./indice");
const { criarApp } = require("./app");

async function main() {
  const config = carregarConfig();
  const { provider, leitura, escrita } = criarContratos(config);

  const indice = criarIndice({
    leitura: leitura,
    provider: provider,
    endereco: config.deploy.address,
    arquivo: path.join(config.pastaDados, "indice-v2.json"),
    blocoInicial: config.deploy.blocoDeploy,
  });
  await indice.iniciar();

  const app = criarApp({
    leitura: leitura,
    escrita: escrita,
    provider: provider,
    indice: indice,
    config: config,
    overrides: OVERRIDES,
  });
  const servidor = app.listen(config.porta, () => {
    console.log(`Backend V2 em http://localhost:${config.porta} | contrato ${config.deploy.address}`);
    if (!config.apiKey) {
      console.log("API_KEY vazia (rotas de escrita desligadas).");
    }
    if (!escrita) {
      console.log("PRIVATE_KEY vazia (backend somente leitura)");
    }
  });

  function encerrar() {
    indice.parar();
    servidor.close(() => process.exit(0));
  }
  process.on("SIGINT", encerrar);
  process.on("SIGTERM", encerrar);
}

main().catch((e) => {
  console.error("Falha ao iniciar:", e.message);
  process.exit(1);
});
