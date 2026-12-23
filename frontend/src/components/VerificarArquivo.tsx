import { useState } from "react";
import { hashDoArquivo } from "../lib/hash";
import { buscarPorHash, type RespostaHash, type Verificacao } from "../lib/api.v2";

function rotulo(r: Verificacao): string {
    if (r.revogado) return "Revogado";
    if (r.valido && r.emissor.ativo === false) return "Válido, mas o emissor foi desativado";
    if (r.valido) return "Válido";
    return "❔ Não registrado";
}

export function VerificarArquivo() {
    const [fase, setFase] = useState("ocioso");
    const [hash, setHash] = useState("");
    const [resposta, setResposta] = useState<RespostaHash | null>(null);
    const [mensagem, setMensagem] = useState("");

    async function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        if (!arquivo) return;
        try {
            setFase("calculando");
            const h = await hashDoArquivo(arquivo); //no navegador
            setHash(h);
            setFase("consultando");
            const r = await buscarPorHash(h); // so o hash vai para a api
            setResposta(r);
            setFase("pronto");
        } catch (err) {
            setMensagem(err instanceof Error ? err.message : String(err));
            setFase("erro");
        }
    }

    return (
        <section>
            <h2>Verificar arquivo</h2>
            <p>O arquivo não sai do seu navegador: só a impressão digital (hash) é consultada.</p>
            <input type="file" onChange={aoEscolher} />

            {fase === "calculando" && <p>Calculando o hash…</p>}
            {fase === "consultando" && <p>Consultando a rede… <code>{hash}</code></p>}
            {fase === "erro" && <p role="alert">Erro: {mensagem}</p>}

            {fase === "pronto" && resposta && (
                <div>
                    <p>Hash: <code>{hash}</code></p>
                    {!resposta.encontrado && (
                        <p>Nenhum emissor conhecido registrou este arquivo. Ele pode ter sido alterado, ou nunca foi registrado.</p>
                    )}
                    <ul>
                        {resposta.resultados.map((r) => (
                            <li key={r.emissor.endereco}>
                                <strong>{rotulo(r)}</strong> — {r.emissor.nome ?? "Emissor sem nome"}{" "}
                                <small>({r.emissor.endereco})</small>
                                <br />
                                Registrado em: {r.registradoEm ?? "—"}
                                {r.revogado && <> · Revogado em: {r.revogadoEm}</>}
                                {r.categoria && <> · Categoria: {r.categoria}</>}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
