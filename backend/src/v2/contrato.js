const { JsonRpcProvider, Wallet, Contract, NonceManager } = require("ethers");

const OVERRIDES = { gasPrice: 0 };

function criarContratos(config) {
  const provider = new JsonRpcProvider(config.rpc, config.chainId, { staticNetwork: true });
  const leitura = new Contract(config.deploy.address, config.abi, provider);

  let escrita = null;
  if (config.privateKey) {
    const carteira = new Wallet(config.privateKey, provider);
    const signer = new NonceManager(carteira);
    escrita = new Contract(config.deploy.address, config.abi, signer);
  }

  return { provider: provider, leitura: leitura, escrita: escrita };
}

module.exports = { criarContratos, OVERRIDES };
