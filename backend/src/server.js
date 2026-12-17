const express = require("express");
const cfg = require("./config");
const { provider, contratoLeitura, contratoEscrita, OVERRIDES } = require("./chain");
const { validarHash } = require("./validacao");
const { iniciarIndexador, ultimosEventos } = require("./indexer");

const app = express();
app.use(express.json());

function responderErro(res, e) {
    const nome = e.revert?.name;
    const mapa = {
        NaoEEmissor: [403, "Conta sem permissão de emissor"],
        NaoEAdmin: [403, "Conta sem permissão de administrador"],
        JaRegistrado: [409, "Documento já registrado"],
        NaoRegistrado: [404, "Documento não registrado"],
        HashVazio: [400, "Hash inválido"],
    };
    if (nome && mapa[nome]) return res.status(mapa[nome][0]).json({ erro: mapa[nome][1], codigo: nome });
    console.error(e);
    return res.status(500).json({ erro: e.shortMessage || e.message });
}

// Saúde: serve para monitoramento (ligação com o assunto "nó caiu / voltou")
app.get("/saude", async (_req, res) => {
    try {
        const [bloco, pares] = await Promise.all([
            provider.getBlockNumber(),
            provider.send("net_peerCount", []),
        ]);
        res.json({ ok: true, rede: cfg.rede, chainId: cfg.chainId, bloco, pares: parseInt(pares, 16) });
    } catch (e) {
        res.status(503).json({ ok: false, erro: e.shortMessage || e.message });
    }
});

// ESCRITA: registra um hash (vira transação)
app.post("/documentos", async (req, res) => {
    const { hash } = req.body ?? {};
    if (!validarHash(hash)) return res.status(400).json({ erro: "hash deve ser 0x + 64 hex" });
    if (!contratoEscrita) return res.status(500).json({ erro: "PRIVATE_KEY não configurada" });
    try {
        const tx = await contratoEscrita.registrar(hash, OVERRIDES); 
        const recibo = await tx.wait();
        res.status(201).json({ txHash: tx.hash, bloco: recibo.blockNumber });
    } catch (e) {
        responderErro(res, e);
    }
});

// LEITURA: consulta (não vira transacao)
app.get("/documentos/:hash", async (req, res) => {
    const { hash } = req.params;
    if (!validarHash(hash)) return res.status(400).json({ erro: "hash inválido" });
    try {
        const r = await contratoLeitura.consultar(hash);
        res.json({
            hash,
            emissor: r.emissor,
            quando: new Date(Number(r.quando) * 1000).toISOString(), 
            revogado: r.revogado,
        });
    } catch (e) {
        responderErro(res, e);
    }
});

// EXERCÍCIO 4.2: crie POST /documentos/:hash/revogar
// [...] complete aqui
app.post("/documentos/:hash/revogar", async (req, res) => {
    const { hash } = req.params;
    if (!validarHash(hash)) return res.status(400).json({ erro: "hash deve ser 0x + 64 hex" });

    try {
        const tx = await contratoEscrita.revogar(hash, OVERRIDES); 
        const recibo = await tx.wait();
        res.json({ txHash: tx.hash, bloco: recibo.blockNumber });
    } catch (e) {
        responderErro(res, e);
    }
})

app.get("/eventos", (_req, res) => res.json(ultimosEventos(50)));

app.listen(cfg.porta, () => {
    console.log(`API em http://localhost:${cfg.porta} (rede ${cfg.rede})`);
    iniciarIndexador();
});
