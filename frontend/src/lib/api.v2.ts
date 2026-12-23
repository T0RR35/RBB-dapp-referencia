const BASE: string = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface EmissorInfo {
  endereco: string;
  nome: string | null;
  ativo: boolean | null;
}

export interface Verificacao {
  emissor: EmissorInfo;
  hash: string;
  registrado: boolean;
  revogado: boolean;
  valido: boolean;
  registradoEm: string | null;
  revogadoEm: string | null;
  categoria: string | null;
  substituidoPor: string | null;
}

export interface RespostaHash {
  hash: string;
  encontrado: boolean;
  resultados: Verificacao[];
}

async function pedir<T>(caminho: string): Promise<T> {
  const resposta = await fetch(`${BASE}${caminho}`);
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(corpo.erro ?? `HTTP ${resposta.status}`);
  return corpo as T;
}

export const buscarPorHash = (hash: string) => pedir<RespostaHash>(`/documentos/${hash}`);
export const listarEmissores = () => pedir<EmissorInfo[]>("/emissores");
