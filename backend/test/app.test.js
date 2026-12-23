const test = require("node:test");
const assert = require("node:assert/strict");
const { keccak256, toUtf8Bytes } = require("ethers");
const { criarApp } = require("../src/v2/app");

const EMISSOR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const HASH = "0x" + "ab".repeat(32);
const ZERO = "0x" + "00".repeat(32);
const REGISTRO_OK = { registradoEm: 1700000000n, revogadoEm: 0n, categoria: ZERO, substituidoPor: ZERO };


function montar(extra = {}) {
    const chamadas = { registrar: [] };
    const leitura = { admin: async () => EMISSOR, consultar: async () => REGISTRO_OK };
    const escrita = {
        registrar: async (hash, cat) => {
            chamadas.registrar.push({ hash, cat });
            return { hash: "0xtx", wait: async () => ({ blockNumber: 7 }) };
        },
        revogar: async () => ({ hash: "0xtx2", wait: async () => ({ blockNumber: 8 }) }),
    };
    const provider = { getBlockNumber: async () => 42 };
    const indice = {
        status: () => ({ ultimoBloco: 42, documentos: 1, emissores: 1 }),
        emissores: () => ({ [EMISSOR.toLowerCase()]: { endereco: EMISSOR, nome: "Emissor Teste", ativo: true } }),
        buscarPorHash: () => [{ emissor: EMISSOR, hash: HASH }],
        listar: () => ({ total: 0, pagina: 1, limite: 20, itens: [] }),
    };
    const config = {
        silencioso: true,
        apiKey: "segredo",
        origemFront: "http://localhost:5173",
        deploy: { address: "0x0000000000000000000000000000000000000001" },
    };
    const app = criarApp({ leitura, escrita, provider, indice, config, ...extra });
    return { app, chamadas };
}

async function comServidor(app, fn) {
    const servidor = app.listen(0);
    try {
        return await fn(`http://127.0.0.1:${servidor.address().port}`);
    } finally {
        servidor.close();
    }
}

test("GET /saude responde ok com o número do bloco", async () => {
    const { app } = montar();
    await comServidor(app, async (base) => {
        const r = await fetch(`${base}/saude`);
        const j = await r.json();
        assert.equal(r.status, 200);
        assert.equal(j.ok, true);
        assert.equal(j.bloco, 42);
    });
});

test("hash inválido → 400", async () => {
    const { app } = montar();
    await comServidor(app, async (base) => {
        const r = await fetch(`${base}/documentos/isso-nao-e-hash`);
        assert.equal(r.status, 400);
    });
});

test("GET /verificar/:emissor/:hash devolve válido + nome do emissor", async () => {
    const { app } = montar();
    await comServidor(app, async (base) => {
        const j = await (await fetch(`${base}/verificar/${EMISSOR}/${HASH}`)).json();
        assert.equal(j.valido, true);
        assert.equal(j.emissor.nome, "Emissor Teste");
    });
});

test("POST /verificar-arquivo calcula o hash do corpo (mesmo cálculo do front)", async () => {
    const { app } = montar();
    await comServidor(app, async (base) => {
        const r = await fetch(`${base}/verificar-arquivo`, {
            method: "POST",
            headers: { "Content-Type": "application/octet-stream" },
            body: "ola",
        });
        const j = await r.json();
        assert.equal(j.hash, keccak256(toUtf8Bytes("ola")));
    });
});

test("escrita sem chave → 401; com chave → 201 e o contrato é chamado", async () => {
    const { app, chamadas } = montar();
    await comServidor(app, async (base) => {
        const corpo = JSON.stringify({ hash: HASH, categoria: "TESTE" });
        const cabecalhos = { "Content-Type": "application/json" };

        const sem = await fetch(`${base}/documentos`, { method: "POST", headers: cabecalhos, body: corpo });
        assert.equal(sem.status, 401);
        assert.equal(chamadas.registrar.length, 0);

        const com = await fetch(`${base}/documentos`, {
            method: "POST", headers: { ...cabecalhos, "x-api-key": "segredo" }, body: corpo,
        });
        assert.equal(com.status, 201);
        assert.equal(chamadas.registrar.length, 1);
        assert.equal(chamadas.registrar[0].hash, HASH);
    });
});

test("erro NaoEEmissor do contrato vira 403", async () => {
    const erro = new Error("revert");
    erro.revert = { name: "NaoEEmissor", args: [EMISSOR] };
    const { app } = montar({ escrita: { registrar: async () => { throw erro; } } });
    await comServidor(app, async (base) => {
        const r = await fetch(`${base}/documentos`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-key": "segredo" },
            body: JSON.stringify({ hash: HASH }),
        });
        const j = await r.json();
        assert.equal(r.status, 403);
        assert.equal(j.erro, "NaoEEmissor");
    });
});

test("erro JaRegistrado vira 409", async () => {
  const erro = new Error("revert");
  erro.revert = { name: "JaRegistrado", args: [EMISSOR, HASH] };
  const { app } = montar({ escrita: { registrar: async () => { throw erro; } } });
  await comServidor(app, async (base) => {
    const r = await fetch(`${base}/documentos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": "segredo" },
      body: JSON.stringify({ hash: HASH }),
    });
    const j = await r.json();
    assert.equal(r.status, 409);
    assert.equal(j.erro, "JaRegistrado");
  });
});

