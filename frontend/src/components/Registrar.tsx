import { useState } from "react";
import { keccak256 } from "ethers";
import { contratoEscrita } from "../lib/contrato.v1";
import { traduzirErro } from "../lib/erros.v1";

export function Registrar() {
    const [hash, setHash] = useState("");
    const [status, setStatus] = useState("");

    // 1) Lê o arquivo NO NAVEGADOR e calcula o hash (o arquivo não é enviado a ninguém)
    async function aoEscolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        if (!arquivo) return;
        const bytes = new Uint8Array(await arquivo.arrayBuffer());
        setHash(keccak256(bytes));
        setStatus("");
    }

    // 2) Registra: a MetaMask pede a assinatura
    async function aoRegistrar() {
        try {
            setStatus("Aguardando assinatura na carteira...");
            const contrato = await contratoEscrita();
            const tx = await contrato.registrar(hash, { gasPrice: 0n });
            setStatus(`Enviada (${tx.hash}). Aguardando entrar no bloco...`);
            const recibo = await tx.wait();
            setStatus(recibo?.status === 1 ? `Registrado no bloco ${recibo.blockNumber}.` : "A transação falhou.");
        } catch (e) {
            setStatus(traduzirErro(e));
        }
    }

    return (
        <section>
            <h2>Registrar documento</h2>
            <input type="file" onChange={aoEscolherArquivo} />
            {hash && <p>Hash: <code>{hash}</code></p>}
            <button disabled={!hash} onClick={aoRegistrar}>Registrar na blockchain</button>
            <p>{status}</p>
        </section>
    );
}
