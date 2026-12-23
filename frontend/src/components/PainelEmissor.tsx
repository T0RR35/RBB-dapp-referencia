import { useState } from "react";
import { encodeBytes32String } from "ethers";
import { hashDoArquivo } from "../lib/hash";
import { contratoComCarteira } from "../lib/contrato.v2";
import { traduzirErro } from "../lib/erros.v2";

export function PainelEmissor() {
    const [hash, setHash] = useState("");
    const [categoria, setCategoria] = useState("GERAL");
    const [msg, setMsg] = useState("");

    async function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        if (arquivo) setHash(await hashDoArquivo(arquivo));
    }

    async function registrar() {
        if (!hash) return;
        try {
            setMsg("Abrindo a MetaMask…");
            const contrato = await contratoComCarteira();
            const tx = await contrato.registrar(hash, encodeBytes32String(categoria)); // envia a transação
            setMsg(`Enviada (${tx.hash}). Aguardando entrar num bloco…`);
            await tx.wait(); // espera o bloco
            setMsg("Registrado!");
        } catch (err) {
            setMsg(traduzirErro(err));
        }
    }

    return (
        <section>
            <h2>Painel do emissor</h2>
            <p>Use uma conta cadastrada como emissor. A MetaMask vai pedir sua confirmação.</p>
            <input type="file" onChange={aoEscolher} />
            <p>Hash: <code>{hash || "—"}</code></p>
            <label>
                Categoria (até 31 letras):{" "}
                <input value={categoria} maxLength={31} onChange={(e) => setCategoria(e.target.value)} />
            </label>
            <button onClick={registrar} disabled={!hash}>Registrar</button>
            <p role="status">{msg}</p>
        </section>
    );
}
