// lê os events do contrato e monta um arquivo JSON consultavel
const fs = require("fs");
const path = require("path");
const { decodeBytes32String } = require("ethers");

function textoDeBytes32(b) {
  try {
    return decodeBytes32String(b);
  } catch {
    return b;
  }
}

function criarIndice({ leitura, provider, endereco, arquivo, blocoInicial, intervaloMs = 5000, tamanhoLote = 1000, log = console }) {
  function novoEstado() {
    return {
      contrato: endereco,
      ultimoBloco: blocoInicial - 1,
      emissores: {},
      documentos: {},
    };
  }

  let estado = novoEstado();
  let timer = null;
  let sincronizando = false;

  function carregar() {
    try {
      const lido = JSON.parse(fs.readFileSync(arquivo, "utf8"));
      if (lido.contrato.toLowerCase() !== endereco.toLowerCase()) {
        log.warn("[indice] arquivo é de outro contrato, vou reconstruir");
        return;
      }
      estado = lido;
    } catch {
      // não tem arquivo ou ele ta quebrado, começa do zero
    }
  }

  function salvar() {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    fs.writeFileSync(arquivo, JSON.stringify(estado));
  }

  async function timestampDoBloco(numero) {
    const bloco = await provider.getBlock(numero);
    return bloco ? Number(bloco.timestamp) : null;
  }

  async function aplicar(ev) {
    const a = ev.args;

    if (ev.eventName === "EmissorDefinido") {
      estado.emissores[a.emissor.toLowerCase()] = {
        endereco: a.emissor,
        nome: a.nome,
        ativo: a.ativo,
      };
    }

    if (ev.eventName === "DocumentoRegistrado") {
      const chave = a.emissor.toLowerCase() + ":" + a.hash.toLowerCase();
      estado.documentos[chave] = {
        emissor: a.emissor,
        hash: a.hash.toLowerCase(),
        categoria: textoDeBytes32(a.categoria),
        bloco: ev.blockNumber,
        tx: ev.transactionHash,
        registradoEm: await timestampDoBloco(ev.blockNumber),
        revogado: false,
      };
    }

    if (ev.eventName === "DocumentoRevogado") {
      const chave = a.emissor.toLowerCase() + ":" + a.hash.toLowerCase();
      const doc = estado.documentos[chave];
      if (doc) {
        doc.revogado = true;
        doc.motivo = a.motivo;
        doc.blocoRevogacao = ev.blockNumber;
        doc.revogadoEm = await timestampDoBloco(ev.blockNumber);
      }
    }
  }

  async function sincronizar() {
    if (sincronizando) {
      return;
    }
    sincronizando = true;

    try {
      const atual = await provider.getBlockNumber();
      if (estado.ultimoBloco > atual) {
        log.warn("[indice] índice à frente da rede, recomeçando do zero");
        estado = novoEstado();
      }

      while (estado.ultimoBloco < atual) {
        const de = estado.ultimoBloco + 1;
        const ate = Math.min(de + tamanhoLote - 1, atual);
        const eventos = await leitura.queryFilter("*", de, ate);

        for (const ev of eventos) {
          await aplicar(ev);
        }

        estado.ultimoBloco = ate;
        salvar();
        if (eventos.length) {
          log.log(`[indice] ${eventos.length} evento(s) até o bloco ${ate}`);
        }
      }
    } catch (e) {
      log.error("[indice] falha ao sincronizar:", e.message);
    }
    sincronizando = false;
  }

  return {
    async iniciar() {
      carregar();
      await sincronizar();
      timer = setInterval(sincronizar, intervaloMs);
      timer.unref();
    },
    parar() {
      clearInterval(timer);
    },
    sincronizar: sincronizar,
    emissores() {
      return estado.emissores;
    },
    buscarPorHash(hash) {
      const h = hash.toLowerCase();
      return Object.values(estado.documentos).filter((d) => d.hash === h);
    },
    listar({ emissor, limite = 20, pagina = 1 } = {}) {
      let itens = Object.values(estado.documentos);
      if (emissor) {
        itens = itens.filter((d) => d.emissor.toLowerCase() === emissor.toLowerCase());
      }
      itens.sort((x, y) => y.bloco - x.bloco); // mais novos primeiro
      const inicio = (pagina - 1) * limite;
      return {
        total: itens.length,
        pagina: pagina,
        limite: limite,
        itens: itens.slice(inicio, inicio + limite),
      };
    },
    status() {
      return {
        ultimoBloco: estado.ultimoBloco,
        documentos: Object.keys(estado.documentos).length,
        emissores: Object.keys(estado.emissores).length,
      };
    },
  };
}

module.exports = { criarIndice };
