// Copia o ABI e o endereco publicado para packages/shared, para backend e front usarem
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const rede = hre.network.name;
  const { chainId } = await hre.ethers.provider.getNetwork();        

  const artefato = await hre.artifacts.readArtifact("RegistroDocumentos"); // contem o ABI
  const diario = path.join(
    __dirname, "..", "ignition", "deployments", `chain-${chainId}`, "deployed_addresses.json"
  );
  const enderecos = JSON.parse(fs.readFileSync(diario, "utf8"));
  const endereco = enderecos["RegistroDocumentosModule#RegistroDocumentos"];
  if (!endereco) throw new Error("Endereço não encontrado no diário do Ignition");

  const saida = path.join(__dirname, "..", "..", "packages", "shared");
  fs.mkdirSync(path.join(saida, "abi"), { recursive: true });
  fs.mkdirSync(path.join(saida, "deployments"), { recursive: true });

  fs.writeFileSync(path.join(saida, "abi", "RegistroDocumentos.json"),
    JSON.stringify(artefato.abi, null, 2));
  fs.writeFileSync(path.join(saida, "deployments", `${rede}.json`),
    JSON.stringify({ chainId: Number(chainId), RegistroDocumentos: endereco }, null, 2));

  console.log(`OK: ${rede} (chainId ${chainId}) -> ${endereco}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
