const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
    const { ethers, network } = hre;
    const arquivo = path.join(__dirname, "..", "..", "packages", "shared", "deployments", `${network.name}.v2.json`);
    const { address } = JSON.parse(fs.readFileSync(arquivo, "utf8"));

    const [conta] = await ethers.getSigners();
    const c = await ethers.getContractAt("RegistroDocumentosV2", address, conta);

    console.log("Cadastrando emissor de exemplo…");
    await (await c.definirEmissor(conta.address, "Emissor Local (dev)", true)).wait();

    const cat = ethers.encodeBytes32String("EXEMPLO");
    const textos = ["ata-001", "ata-002", "ata-003"];
    for (const t of textos) {
        const h = ethers.keccak256(ethers.toUtf8Bytes(t));
        if (await c.valido(conta.address, h)) { console.log("já existe:", t); continue; }
        await (await c.registrar(h, cat)).wait();
        console.log("registrado:", t, h);
    }

    const rev = ethers.keccak256(ethers.toUtf8Bytes("ata-cancelada"));
    if (!(await c.consultar(conta.address, rev)).registradoEm) {
        await (await c.registrar(rev, cat)).wait();
        await (await c.revogar(rev, "documento cancelado (exemplo)")).wait();
        console.log("registrado e revogado: ata-cancelada");
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
