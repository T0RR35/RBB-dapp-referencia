// lê packages/shared/deployments/<rede>.json e escreve frontend/.env.local
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const rede = process.env.REDE || "toy";
const d = require(`../packages/shared/deployments/${rede}.json`);
const rpc = process.env.RPC_TOY;

const linhas = [
    `VITE_REDE=${rede}`,
    `VITE_CHAIN_ID=${d.chainId}`,
    `VITE_RPC_URL=${rpc}`,
    `VITE_CONTRATO=${d.RegistroDocumentos}`,
];
fs.writeFileSync(path.join(__dirname, "..", "frontend", ".env.local"), linhas.join("\n") + "\n");
console.log("frontend/.env.local gerado para a rede", rede);
