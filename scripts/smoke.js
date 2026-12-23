// confere se as peças principais do projeto estao de pe
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");

// nao imprime nada so le pra ver se ta tudo ok
function lerEnv() {
    const arquivo = path.join(RAIZ, ".env");
    const saida = {};
    if (!fs.existsSync(arquivo)) {
        return saida;
    }

    const linhas = fs.readFileSync(arquivo, "utf8").split(/\r?\n/);
    for (const linha of linhas) {
        if (linha.trim() === "") continue;
        if (linha.trim().startsWith("#")) continue;

        const partes = linha.split("=");
        const chave = partes[0].trim();
        const valor = partes.slice(1).join("=").trim();
        saida[chave] = valor.replace(/^["']|["']$/g, "");
    }
    return saida;
}

const env = { ...lerEnv(), ...process.env };
const RPC = env.RPC_TOY || "http://127.0.0.1:10003";
const API = process.argv[2] || env.API_URL || "http://localhost:3000";

let falhas = 0;

function ok(msg) {
    console.log("✅", msg);
}

function aviso(msg) {
    console.log("⚠️ ", msg);
}

function falha(msg) {
    console.log("❌", msg);
    falhas = falhas + 1;
}

function esperar(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rpc(metodo, params = []) {
    const resp = await fetch(RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: metodo, params }),
        signal: AbortSignal.timeout(5000),
    });
    const json = await resp.json();
    if (json.error) {
        throw new Error(json.error.message);
    }
    return json.result;
}

function enderecoDoDeployment(arquivo) {
    const caminho = path.join(RAIZ, "packages", "shared", "deployments", arquivo);
    if (!fs.existsSync(caminho)) {
        return null;
    }
    const d = JSON.parse(fs.readFileSync(caminho, "utf8"));
    if (d.address) return d.address;
    if (d.endereco) return d.endereco;
    if (d.contractAddress) return d.contractAddress;
    return null;
}

async function main() {
    //verifica se o no responde
    let bloco1;
    try {
        const chainId = parseInt(await rpc("eth_chainId"), 16);
        bloco1 = parseInt(await rpc("eth_blockNumber"), 16);
        ok(`RPC responde em ${RPC} (chainId ${chainId}, bloco ${bloco1})`);
        if (env.CHAIN_ID_TOY && Number(env.CHAIN_ID_TOY) !== chainId) {
            falha(`CHAIN_ID_TOY no .env é ${env.CHAIN_ID_TOY}, mas a rede diz ${chainId}`);
        }
    } catch (e) {
        falha(`RPC não respondeu em ${RPC}: ${e.message}  → rode: npm run infra:up`);
        return;
    }

    //verifica se os blocos estao sendo produzidos
    console.log("… aguardando 8 s para ver se aparece um bloco novo");
    await esperar(8000);
    const bloco2 = parseInt(await rpc("eth_blockNumber"), 16);
    if (bloco2 > bloco1) {
        ok(`Blocos sendo produzidos (${bloco1} → ${bloco2})`);
    } else {
        falha(`O bloco não andou (${bloco1} → ${bloco2}). O validator está de pé?`);
    }

    // verifica se contratos publicados ainda existem na rede
    for (const arquivo of ["toy.json", "toy.v2.json"]) {
        const endereco = enderecoDoDeployment(arquivo);
        if (!endereco) {
            aviso(`${arquivo}: não encontrei endereço (ainda não fez deploy?)`);
            continue;
        }
        const codigo = await rpc("eth_getCode", [endereco, "latest"]);
        if (codigo && codigo !== "0x") {
            ok(`${arquivo}: há contrato em ${endereco}`);
        } else {
            falha(`${arquivo}: NÃO há contrato em ${endereco} → a rede foi recriada? Refaça o deploy`);
        }
    }

    //verifica se backend responde
    try {
        const r = await fetch(`${API}/saude`, { signal: AbortSignal.timeout(3000) });
        if (r.ok) {
            ok(`Backend responde em ${API}/saude`);
        } else {
            aviso(`Backend respondeu ${r.status} em /saude`);
        }
    } catch {
        aviso(`Backend não respondeu em ${API} (tudo bem se você ainda não o subiu)`);
    }
}

main()
    .catch((e) => {
        console.log("Erro inesperado:", e.message);
        falhas = falhas + 1;
    })
    .finally(() => {
        if (falhas) {
            console.log(`\n${falhas} problema(s) encontrado(s).`);
        } else {
            console.log("\nTudo de pé.");
        }
        process.exit(falhas ? 1 : 0);
    });
