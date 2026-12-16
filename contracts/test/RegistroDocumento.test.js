const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RegistroDocumentos", function () {
  let registro, admin, emissor, intruso;
  const hash = ethers.id("documento-1"); 

  beforeEach(async () => {
    [admin, emissor, intruso] = await ethers.getSigners(); // contas de teste
    const Fabrica = await ethers.getContractFactory("RegistroDocumentos");
    registro = await Fabrica.deploy(); // admin publica
    await registro.waitForDeployment();
    await registro.definirEmissor(emissor.address, true); // admin autoriza um emissor
  });

  it("emissor registra e emite evento", async () => {
    await expect(registro.connect(emissor).registrar(hash))
      .to.emit(registro, "DocumentoRegistrado")
      .withArgs(hash, emissor.address);
    expect(await registro.existe(hash)).to.equal(true);
    expect(await registro.valido(hash)).to.equal(true);
  });

  it("intruso nao registra", async () => {
    await expect(registro.connect(intruso).registrar(hash))
      .to.be.revertedWithCustomError(registro, "NaoEEmissor")
      .withArgs(intruso.address);
  });

  it("nao aceita o mesmo hash duas vezes", async () => {
    await registro.connect(emissor).registrar(hash);
    await expect(registro.connect(emissor).registrar(hash))
      .to.be.revertedWithCustomError(registro, "JaRegistrado");
  });

  it("recusa hash zerado", async () => {
    await expect(registro.connect(emissor).registrar(ethers.ZeroHash))
      .to.be.revertedWithCustomError(registro, "HashVazio");
  });

  it("emissor revoga o proprio registro", async () => {
    await registro.connect(emissor).registrar(hash);
    await registro.connect(emissor).revogar(hash);
    expect(await registro.valido(hash)).to.equal(false);
    expect(await registro.existe(hash)).to.equal(true); // existe, mas não vale
  });

  it("intruso nao revoga", async () => {
    await registro.connect(emissor).registrar(hash);
    await expect(registro.connect(intruso).revogar(hash))
      .to.be.revertedWithCustomError(registro, "NaoEAdmin");
  });

  it("so o admin cadastra emissores", async () => {
    await expect(registro.connect(intruso).definirEmissor(intruso.address, true))
      .to.be.revertedWithCustomError(registro, "NaoEAdmin");
  });

  it("admin revoga registro de outro emissor", async () => {
    await registro.connect(emissor).registrar(hash);
    await registro.connect(admin).revogar(hash);
    expect(await registro.valido(hash)).to.equal(false);
  });

  it("conta registros", async () => {
    await registro.connect(emissor).registrar(hash);
    await registro.connect(emissor).registrar(ethers.id("outro"));
    expect(await registro.totalRegistros()).to.equal(2n); 
    });
});
