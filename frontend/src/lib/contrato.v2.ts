import { BrowserProvider, Contract } from "ethers";

import abi from "../../../packages/shared/abi/RegistroDocumentosV2.json";

const ENDERECO = import.meta.env.VITE_CONTRATO_V2 as string | undefined;

// Abre a MetaMask e devolve o contrato "conectado" à conta escolhida (pode ESCREVER).
export async function contratoComCarteira(): Promise<Contract> {
  if (!ENDERECO) throw new Error("VITE_CONTRATO_V2 não definido. Rode: npm run front:env:v2");
  const eth = (window as any).ethereum;
  if (!eth) throw new Error("MetaMask não encontrada neste navegador.");
  const provider = new BrowserProvider(eth);
  await provider.send("eth_requestAccounts", []); // pede permissão para ver a conta
  const signer = await provider.getSigner();
  return new Contract(ENDERECO, abi, signer);
}
