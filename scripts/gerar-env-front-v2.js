const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const caminhoDeploy = path.join(RAIZ, "packages", "shared", "deployments", "toy.v2.json");
const deploy = JSON.parse(fs.readFileSync(caminhoDeploy, "utf8"));
const alvo = path.join(RAIZ, "frontend", ".env.local");

const linhas = [];
if (fs.existsSync(alvo)) {
  const antigas = fs.readFileSync(alvo, "utf8").split(/\r?\n/);
  for (const linha of antigas) {
    if (linha === "") continue;
    if (linha.startsWith("VITE_CONTRATO_V2=")) continue;
    if (linha.startsWith("VITE_API_URL=")) continue;
    linhas.push(linha);
  }
}

linhas.push("VITE_CONTRATO_V2=" + deploy.address);
linhas.push("VITE_API_URL=" + (process.env.API_URL || "http://localhost:3000"));
fs.writeFileSync(alvo, linhas.join("\n") + "\n");
console.log("Atualizado:", alvo);
