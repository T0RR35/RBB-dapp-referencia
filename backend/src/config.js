const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const rede = process.env.REDE || "toy"; // só toy (local)
const deploy = require(`../../packages/shared/deployments/${rede}.json`); // endereço + chainId
const abi = require("../../packages/shared/abi/RegistroDocumentos.json");

const rpcPorRede = { toy: process.env.RPC_TOY };

module.exports = {
    rede,
    rpcUrl: rpcPorRede[rede],
    chainId: deploy.chainId,
    endereco: deploy.RegistroDocumentos,
    abi,
    privateKey: process.env.PRIVATE_KEY,
    porta: Number(process.env.PORT || 3000),
};
