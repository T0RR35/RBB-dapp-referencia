import { Registrar } from "./components/Registrar";
import { Consultar } from "./components/Consultar";
import { config } from "./config";

export default function App() {
  return (
    <main style={{ maxWidth: 800, margin: "2rem auto", fontFamily: "sans-serif" }}>
      <h1>Registro de Documentos</h1>
      <p>Rede: {config.rede} (chainId {config.chainId}) | Contrato: <code>{config.contrato}</code></p>
      <Registrar />
      <hr />
      <Consultar />
    </main>
  );
}
