import { BrowserProvider, Contract, JsonRpcProvider, type Eip1193Provider } from "ethers";
import abi from "../../../packages/shared/abi/RegistroDocumentos.json"; // o ABI compartilhado
import { config } from "../config";

declare global {
  interface Window { ethereum?: Eip1193Provider }
}

//leitura fala direto com o no
export function contratoLeitura(): Contract {
  const provider = new JsonRpcProvider(config.rpcUrl, config.chainId, { staticNetwork: true });
  return new Contract(config.contrato, abi, provider);
}

// garante que o MetaMask esta na rede certa ou oferece adiciona-la
async function garantirRede(): Promise<void> {
  const chainIdHex = "0x" + config.chainId.toString(16);
  try {
    await window.ethereum!.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
  } catch {
    await window.ethereum!.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId: chainIdHex,
        chainName: `RBB (${config.rede})`,
        rpcUrls: [config.rpcUrl],
        nativeCurrency: { name: "Moeda nativa", symbol: "ETH", decimals: 18 }, // ⚠️ símbolo é só rótulo
      }],
    });
  }
}

// na escrita a carteira assina 
export async function contratoEscrita(): Promise<Contract> {
  if (!window.ethereum) throw new Error("MetaMask não encontrada");
  await garantirRede();
  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  return new Contract(config.contrato, abi, signer);
}