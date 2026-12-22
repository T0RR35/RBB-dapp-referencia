// Copia o ABI e o endereco publicado para packages/shared, para backend e front usarem
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const { ethers, network, artifacts } = hre;
  const [deployer] = await ethers.getSigners();
  console.log(`Rede: ${network.name} | quem publica (será o admin): ${deployer.address}`);

  const Fabrica = await ethers.getContractFactory("RegistroDocumentosV2");
  const contrato = await Fabrica.deploy(deployer.address);
  await contrato.waitForDeployment();

  const endereco = await contrato.getAddress();
  const recibo = await contrato.deploymentTransaction().wait();
  const { chainId } = await ethers.provider.getNetwork();

  const compartilhado = path.join(__dirname, "..", "..", "packages", "shared");
  fs.mkdirSync(path.join(compartilhado, "abi"), { recursive: true });
  fs.mkdirSync(path.join(compartilhado, "deployments"), { recursive: true });

  const { abi } = await artifacts.readArtifact("RegistroDocumentosV2");
  fs.writeFileSync(
    path.join(compartilhado, "abi", "RegistroDocumentosV2.json"),
    JSON.stringify(abi, null, 2)
  );

  const info = {
    contrato: "RegistroDocumentosV2",
    rede: network.name,
    chainId: Number(chainId),
    address: endereco,
    admin: deployer.address,
    blocoDeploy: recibo.blockNumber,
    txDeploy: recibo.hash,
  };
  fs.writeFileSync(
    path.join(compartilhado, "deployments", `${network.name}.v2.json`),
    JSON.stringify(info, null, 2)
  );

  console.log("Publicado em", endereco, "no bloco", recibo.blockNumber);
}

main().catch((e) => { console.error(e); process.exit(1); });
