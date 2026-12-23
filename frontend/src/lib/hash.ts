import { keccak256 } from "ethers";

// le o arquivo na memoria do navegador e devolve o hash
export async function hashDoArquivo(arquivo: File): Promise<string> {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  return keccak256(bytes);
}
