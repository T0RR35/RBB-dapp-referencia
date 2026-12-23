import { useState } from "react";
import { VerificarArquivo } from "./components/VerificarArquivo";
import { PainelEmissor } from "./components/PainelEmissor";

export default function App() {
  const [aba, setAba] = useState<"verificar" | "emissor">("verificar");
  return (
    <main>
      <h1>Registro de Documentos (V2)</h1>
      <nav>
        <button onClick={() => setAba("verificar")} disabled={aba === "verificar"}>Verificar</button>
        <button onClick={() => setAba("emissor")} disabled={aba === "emissor"}>Emissor</button>
      </nav>
      {aba === "verificar" ? <VerificarArquivo /> : <PainelEmissor />}
    </main>
  );
}
