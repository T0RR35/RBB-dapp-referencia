const { ethers } = require("ethers");
const cfg = require("./config");

const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId, { staticNetwork: true });

// leitur = sem chave
const contratoLeitura = new ethers.Contract(cfg.endereco, cfg.abi, provider);

// escrita = com chave
let contratoEscrita = null;
if (cfg.privateKey) {
    const carteira = new ethers.Wallet(cfg.privateKey, provider);
    const signer = new ethers.NonceManager(carteira);
    //esse NonceManager controla o nonce para várias transações seguidas não usarem o mesmo numero

    contratoEscrita = new ethers.Contract(cfg.endereco, cfg.abi, signer);
}

// rede com preço de gas zero
const OVERRIDES = { gasPrice: 0n };

module.exports = { provider, contratoLeitura, contratoEscrita, OVERRIDES };
