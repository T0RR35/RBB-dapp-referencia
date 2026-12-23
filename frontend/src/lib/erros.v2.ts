export function traduzirErro(err: any): string {
    if (err?.code === "ACTION_REJECTED" || err?.code === 4001) return "Você cancelou na MetaMask.";
    switch (err?.revert?.name) {
        case "NaoEEmissor": return "Esta conta não é um emissor ativo.";
        case "JaRegistrado": return "Este documento já foi registrado por esta conta.";
        case "JaRevogado": return "Este documento já foi revogado.";
        case "NaoExiste": return "Este documento não foi registrado por essa conta.";
        
        default: break;
    }
    return err?.shortMessage ?? err?.message ?? "Erro desconhecido.";
}
