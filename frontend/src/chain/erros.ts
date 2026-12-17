// MENSAGENS AMIGAVEIS

export function traduzirErro(e: unknown): string {
  const err = e as { revert?: { name?: string }; shortMessage?: string; message?: string };
  const mapa: Record<string, string> = {
    NaoEEmissor: "Sua conta não tem permissão de emissor",
    JaRegistrado: "Este documento já foi registrado",
    HashVazio: "O hash é inválido.",
    NaoRegistrado: "Documento não encontrado."
  };
  const nome = err.revert?.name;
  return (nome && mapa[nome]) || err.shortMessage || err.message || "Erro desconhecido";
}
