const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("RegistroDocumentosModule", (m) => {
  const registro = m.contract("RegistroDocumentos"); 
  return { registro };
});
