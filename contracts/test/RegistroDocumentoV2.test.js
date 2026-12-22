const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const hashDe = (texto) => ethers.keccak256(ethers.toUtf8Bytes(texto));
const CAT = ethers.encodeBytes32String("DIPLOMA"); 

async function implantar() {
  const [admin, uni, golpista, outro] = await ethers.getSigners();
  const Fabrica = await ethers.getContractFactory("RegistroDocumentosV2");
  const c = await Fabrica.deploy(admin.address);
  await c.definirEmissor(uni.address, "Universidade Exemplo", true);
  return { c, admin, uni, golpista, outro };
}

describe("RegistroDocumentosV2", () => {
  describe("administração", () => {
    it("só o admin define emissores", async () => {
      const { c, golpista } = await loadFixture(implantar);
      await expect(c.connect(golpista).definirEmissor(golpista.address, "Eu", true))
        .to.be.revertedWithCustomError(c, "NaoEAdmin")
        .withArgs(golpista.address);
    });

    it("guarda o nome e emite evento", async () => {
      const { c, admin, outro } = await loadFixture(implantar);
      await expect(c.connect(admin).definirEmissor(outro.address, "Órgão X", true))
        .to.emit(c, "EmissorDefinido")
        .withArgs(outro.address, "Órgão X", true);
      const [ativo, nome] = await c.dadosEmissor(outro.address);
      expect(ativo).to.equal(true);
      expect(nome).to.equal("Órgão X");
    });

    it("recusa endereço zero como admin no deploy", async () => {
      const Fabrica = await ethers.getContractFactory("RegistroDocumentosV2");
      await expect(Fabrica.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(Fabrica, "EnderecoZero");
    });
  });

  describe("registrar", () => {
    it("emissor ativo registra e a consulta devolve os dados", async () => {
      const { c, uni } = await loadFixture(implantar);
      const h = hashDe("diploma-ana");
      await expect(c.connect(uni).registrar(h, CAT))
        .to.emit(c, "DocumentoRegistrado")
        .withArgs(uni.address, h, CAT);
      const r = await c.consultar(uni.address, h);
      expect(r.categoria).to.equal(CAT);
      expect(r.registradoEm).to.be.greaterThan(0n);
      expect(await c.valido(uni.address, h)).to.equal(true);
    });

    it("quem não é emissor não registra", async () => {
      const { c, golpista } = await loadFixture(implantar);
      await expect(c.connect(golpista).registrar(hashDe("x"), CAT))
        .to.be.revertedWithCustomError(c, "NaoEEmissor")
        .withArgs(golpista.address);
    });

    it("não registra o mesmo hash duas vezes pelo mesmo emissor", async () => {
      const { c, uni } = await loadFixture(implantar);
      const h = hashDe("repetido");
      await c.connect(uni).registrar(h, CAT);
      await expect(c.connect(uni).registrar(h, CAT)).to.be.revertedWithCustomError(c, "JaRegistrado");
    });

    it("hash zero é inválido", async () => {
      const { c, uni } = await loadFixture(implantar);
      await expect(c.connect(uni).registrar(ethers.ZeroHash, CAT)).to.be.revertedWithCustomError(c, "HashInvalido");
    });

    it("NAMESPACE: outro emissor registrar o mesmo hash não atrapalha o primeiro", async () => {
      const { c, admin, uni, outro } = await loadFixture(implantar);
      await c.connect(admin).definirEmissor(outro.address, "Outro Órgão", true);
      const h = hashDe("documento-publico");
      await c.connect(outro).registrar(h, CAT); 
      await c.connect(uni).registrar(h, CAT);  
      expect(await c.valido(outro.address, h)).to.equal(true);
      expect(await c.valido(uni.address, h)).to.equal(true);
    });

    it("emissor desativado não registra mais", async () => {
      const { c, admin, uni } = await loadFixture(implantar);
      await c.connect(admin).definirEmissor(uni.address, "Universidade Exemplo", false);
      await expect(c.connect(uni).registrar(hashDe("y"), CAT)).to.be.revertedWithCustomError(c, "NaoEEmissor");
    });
  });

  describe("revogar", () => {
    it("revoga e a consulta passa a dizer inválido", async () => {
      const { c, uni } = await loadFixture(implantar);
      const h = hashDe("cancelado");
      await c.connect(uni).registrar(h, CAT);
      await expect(c.connect(uni).revogar(h, "emitido por engano"))
        .to.emit(c, "DocumentoRevogado")
        .withArgs(uni.address, h, "emitido por engano");
      expect(await c.valido(uni.address, h)).to.equal(false);
      expect((await c.consultar(uni.address, h)).revogadoEm).to.be.greaterThan(0n);
    });

    it("não revoga duas vezes", async () => {
      const { c, uni } = await loadFixture(implantar);
      const h = hashDe("duas-vezes");
      await c.connect(uni).registrar(h, CAT);
      await c.connect(uni).revogar(h, "1");
      await expect(c.connect(uni).revogar(h, "2")).to.be.revertedWithCustomError(c, "JaRevogado");
    });

    it("não dá para revogar o registro de OUTRO emissor", async () => {
      const { c, admin, uni, outro } = await loadFixture(implantar);
      await c.connect(admin).definirEmissor(outro.address, "Outro Órgão", true);
      const h = hashDe("do-uni");
      await c.connect(uni).registrar(h, CAT);
      await expect(c.connect(outro).revogar(h, "tentando")).to.be.revertedWithCustomError(c, "NaoExiste");
      expect(await c.valido(uni.address, h)).to.equal(true);
    });

    it("substituir revoga o antigo e registra o novo", async () => {
        const { c, uni } = await loadFixture(implantar);
        const antigo = hashDe("diploma-v1");
        const novo = hashDe("diploma-v2");
        await c.connect(uni).registrar(antigo, CAT);
        await c.connect(uni).substituir(antigo, novo, CAT, "correção de nome");
        expect(await c.valido(uni.address, antigo)).to.equal(false);
        expect(await c.valido(uni.address, novo)).to.equal(true);
        expect((await c.consultar(uni.address, antigo)).substituidoPor).to.equal(novo);
    });
  });

  describe("lote", () => {
    it("registra vários de uma vez", async () => {
      const { c, uni } = await loadFixture(implantar);
      const hashes = ["a", "b", "c"].map(hashDe);
      await c.connect(uni).registrarLote(hashes, CAT);
      for (const h of hashes) expect(await c.valido(uni.address, h)).to.equal(true);
    });

    it("recusa lote vazio e lote acima do limite", async () => {
      const { c, uni } = await loadFixture(implantar);
      await expect(c.connect(uni).registrarLote([], CAT)).to.be.revertedWithCustomError(c, "LoteVazio");
      const muitos = Array.from({ length: 101 }, (_, i) => hashDe("d" + i));
      await expect(c.connect(uni).registrarLote(muitos, CAT))
        .to.be.revertedWithCustomError(c, "LoteGrande")
        .withArgs(101, 100);
    });

    it("se UM hash do lote já existe, o lote INTEIRO é desfeito", async () => {
      const { c, uni } = await loadFixture(implantar);
      const [a, b] = ["la", "lb"].map(hashDe);
      await c.connect(uni).registrar(b, CAT);
      await expect(c.connect(uni).registrarLote([a, b], CAT)).to.be.revertedWithCustomError(c, "JaRegistrado");
      expect(await c.valido(uni.address, a)).to.equal(false); // `a` também não ficou registrado
    });
  });

  describe("troca de admin", () => {
    it("só o admin propõe", async () => {
      const { c, golpista } = await loadFixture(implantar);
      await expect(c.connect(golpista).proporAdmin(golpista.address)).to.be.revertedWithCustomError(c, "NaoEAdmin");
    });
  });
});
