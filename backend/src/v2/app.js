const express = require("express");
const { isAddress, keccak256, encodeBytes32String, decodeBytes32String, ZeroHash } = require("ethers");

const HASH_REGEX = /^0x[0-9a-fA-F]{64}$/;

function validarHash(h) {
  if (typeof h !== "string") {
    return false;
  }
  return HASH_REGEX.test(h);
}

function inteiro(valor, padrao) {
  const numero = parseInt(valor, 10);
  if (isNaN(numero)) {
    return padrao;
  }
  return numero;
}

const STATUS_POR_ERRO = {
  NaoEEmissor: 403,
  NaoEAdmin: 403,
  JaRegistrado: 409,
  JaRevogado: 409,
  NaoExiste: 404,
  HashInvalido: 400,
  LoteVazio: 400,
  LoteGrande: 400,
};

function responderErro(res, e) {
  const nome = e.revert ? e.revert.name : null;// o ethers decodifica o erro customizado aqui
  if (STATUS_POR_ERRO[nome]) {
    const detalhe = e.revert.args ? Array.from(e.revert.args).map(String) : [];
    return res.status(STATUS_POR_ERRO[nome]).json({ erro: nome, detalhe: detalhe });
  }
  console.error("[erro]", e.shortMessage || e.message);
  return res.status(500).json({ erro: "ErroInterno" });
}

function paraData(seg) {
  if (BigInt(seg) > 0n) {
    return new Date(Number(seg) * 1000).toISOString();
  }
  return null;
}

function textoCategoria(b) {
  try {
    return decodeBytes32String(b);
  } catch {
    return b;
  }
}

//transforma a resposta crua do contrato num json amigavel
function formatar(emissor, hash, r, info) {
  const registrado = BigInt(r.registradoEm) > 0n;
  const revogado = BigInt(r.revogadoEm) > 0n;

  return {
    emissor: {
      endereco: emissor,
      nome: info ? info.nome : null,
      ativo: info ? info.ativo : null,
    },
    hash: hash,
    registrado: registrado,
    revogado: revogado,
    valido: registrado && !revogado,
    registradoEm: paraData(r.registradoEm),
    revogadoEm: paraData(r.revogadoEm),
    categoria: registrado ? textoCategoria(r.categoria) : null,
    substituidoPor: r.substituidoPor === ZeroHash ? null : r.substituidoPor,
  };
}

function criarApp({ leitura, escrita, provider, indice, config, overrides = {} }) {
  const app = express();
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    res.set("Access-Control-Allow-Origin", config.origemFront);
    res.set("Access-Control-Allow-Headers", "Content-Type,x-api-key");
    res.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  app.use((req, res, next) => {
    if (config.silencioso) {
      return next();
    }
    const t0 = Date.now();
    res.on("finish", () => {
      console.log(JSON.stringify({
        t: new Date().toISOString(),
        metodo: req.method,
        url: req.originalUrl.split("?")[0],
        status: res.statusCode,
        ms: Date.now() - t0,
      }));
    });
    next();
  });

  function exigirChave(req, res, next) {
    if (!config.apiKey) {
      return res.status(503).json({ erro: "API_KEY não configurada no servidor" });
    }
    if (req.get("x-api-key") !== config.apiKey) {
      return res.status(401).json({ erro: "Chave de API inválida" });
    }
    next();
  }

  function limitarEscrita(maxPorMinuto = 10) {
    const janela = new Map();

    return (req, res, next) => {
      const atual = janela.get(req.ip) || { inicio: Date.now(), contagem: 0 };
      if (Date.now() - atual.inicio > 60_000) {
        atual.inicio = Date.now();
        atual.contagem = 0;
      }
      atual.contagem = atual.contagem + 1;
      janela.set(req.ip, atual);

      if (atual.contagem > maxPorMinuto) {
        return res.status(429).json({ erro: "muitas requisições, tente em 1 minuto" });
      }
      next();
    };
  }

  async function verificarHash(hash) {
    const emissores = indice.emissores();
    const candidatos = indice.buscarPorHash(hash);
    const resultados = [];

    for (const c of candidatos) {
      const r = await leitura.consultar(c.emissor, hash);
      const info = emissores[c.emissor.toLowerCase()];
      resultados.push(formatar(c.emissor, hash, r, info));
    }

    return { hash: hash, encontrado: resultados.length > 0, resultados: resultados };
  }

  // ROTAS GET
  app.get("/saude", async (req, res) => {
    try {
      const bloco = await provider.getBlockNumber();
      const admin = await leitura.admin();
      res.json({
        ok: true,
        bloco: bloco,
        contrato: config.deploy.address,
        admin: admin,
        indice: indice.status(),
      });
    } catch {
      res.status(503).json({ ok: false, erro: "O nó não respondeu" });
    }
  });

  app.get("/emissores", (req, res) => {
    res.json(Object.values(indice.emissores()));
  });

  app.get("/documentos", (req, res) => {
    const { emissor } = req.query;
    if (emissor !== undefined && !isAddress(emissor)) {
      return res.status(400).json({ erro: "emissor inválido" });
    }

    const limite = Math.min(100, Math.max(1, inteiro(req.query.limite, 20)));
    const pagina = Math.max(1, inteiro(req.query.pagina, 1));
    res.json(indice.listar({ emissor: emissor, limite: limite, pagina: pagina }));
  });

  app.get("/documentos/:hash", async (req, res) => {
    if (!validarHash(req.params.hash)) {
      return res.status(400).json({ erro: "hash inválido" });
    }
    try {
      res.json(await verificarHash(req.params.hash.toLowerCase()));
    } catch (e) {
      responderErro(res, e);
    }
  });

  app.get("/verificar/:emissor/:hash", async (req, res) => {
    const { emissor, hash } = req.params;
    if (!isAddress(emissor)) {
      return res.status(400).json({ erro: "emissor inválido" });
    }
    if (!validarHash(hash)) {
      return res.status(400).json({ erro: "hash inválido" });
    }
    try {
      const hashMinusculo = hash.toLowerCase();
      const r = await leitura.consultar(emissor, hashMinusculo);
      const info = indice.emissores()[emissor.toLowerCase()];
      res.json(formatar(emissor, hashMinusculo, r, info));
    } catch (e) {
      responderErro(res, e);
    }
  });

  app.post("/verificar-arquivo", express.raw({ type: "*/*", limit: "10mb" }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ erro: "envie o arquivo no corpo" });
    }
    try {
      res.json(await verificarHash(keccak256(req.body)));
    } catch (e) {
      responderErro(res, e);
    }
  });

  // ROTAS POST (TEM QUE TER CHAVE)
  app.post("/documentos", exigirChave, limitarEscrita(), express.json({ limit: "10kb" }), async (req, res) => {
    if (!escrita) {
      return res.status(503).json({ erro: "PRIVATE_KEY não configurada" });
    }

    const { hash, categoria = "GERAL" } = req.body;
    if (!validarHash(hash)) {
      return res.status(400).json({ erro: "hash inválido" });
    }

    let cat;
    try {
      cat = encodeBytes32String(categoria);
    } catch {
      return res.status(400).json({ erro: "categoria inválida (até 31 caracteres)" });
    }

    try {
      const tx = await escrita.registrar(hash.toLowerCase(), cat, overrides);
      const recibo = await tx.wait();
      res.status(201).json({ hash: hash.toLowerCase(), tx: tx.hash, bloco: recibo.blockNumber });
    } catch (e) {
      responderErro(res, e);
    }
  });

  app.post("/documentos/:hash/revogar", exigirChave, limitarEscrita(), express.json({ limit: "10kb" }), async (req, res) => {
    if (!escrita) {
      return res.status(503).json({ erro: "PRIVATE_KEY não configurada" });
    }
    if (!validarHash(req.params.hash)) {
      return res.status(400).json({ erro: "hash inválido" });
    }

    const motivo = String(req.body.motivo || "").slice(0, 200);
    try {
      const tx = await escrita.revogar(req.params.hash.toLowerCase(), motivo, overrides);
      const recibo = await tx.wait();
      res.json({ tx: tx.hash, bloco: recibo.blockNumber });
    } catch (e) {
      responderErro(res, e);
    }
  });

  app.use((err, req, res, next) => {
    if (err.type === "entity.too.large") {
      return res.status(413).json({ erro: "corpo grande demais" });
    }
    if (err instanceof SyntaxError) {
      return res.status(400).json({ erro: "JSON inválido" });
    }
    console.error("[erro]", err.message);
    res.status(500).json({ erro: "ErroInterno" });
  });

  return app;
}

module.exports = { criarApp, validarHash, formatar };
