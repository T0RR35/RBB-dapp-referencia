import { useState } from "react";
import { contratoLeitura } from "../lib/contrato.v1";
import { traduzirErro } from "../lib/erros.v1";

export function Consultar() {
    const [hash, setHash] = useState("");
    const [resultado, setResultado] = useState("");

    async function aoConsultar() {
        try {
            const r = await contratoLeitura().consultar(hash); // leitura = sem carteira e sem gas
            setResultado(
                `Emissor: ${r.emissor} | Registrado em: ${new Date(Number(r.quando) * 1000).toLocaleString("pt-BR")} | ` +
                (r.revogado ? "REVOGADO" : "válido")
            );
        } catch (e) {
            setResultado(traduzirErro(e));
        }
    }

    return (
        <section>
            <h2>Consultar documento</h2>
            <input value={hash} onChange={(e) => setHash(e.target.value)} placeholder="0x..." size={70} />
            <button onClick={aoConsultar}>Consultar</button>
            <p>{resultado}</p>
        </section>
    );
}
