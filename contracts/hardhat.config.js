require("@nomicfoundation/hardhat-toolbox"); 
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") }); 

const { PRIVATE_KEY, RPC_TOY, CHAIN_ID_TOY } = process.env;

const accounts = PRIVATE_KEY ? [PRIVATE_KEY] : [];

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      evmVersion: "berlin",          
      optimizer: { enabled: true, runs: 200 }, // reduz gas em uso
    },
  },
  networks: {

    toy: {
      url: RPC_TOY || "http://127.0.0.1:10003", // writer
      ...(CHAIN_ID_TOY ? { chainId: Number(CHAIN_ID_TOY) } : {}),
      accounts,
      gasPrice: 0,                  
    },
    // Só existe a rede "toy" (local). Não há outra rede real configurada de proposito
    // este repositório não conecta a nenhuma rede/aplicação real.
  },
  gasReporter: { enabled: process.env.REPORT_GAS === "true" },
};
