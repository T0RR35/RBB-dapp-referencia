# RBB DApp de Referência

Projeto simples e local para estudo. Uma aplicação descentralizada (dApp) pequena, com rede blockchain rodando na própria máquina, contrato inteligente, backend e frontend, etc.

> **Status:** este repositório serve como base de aprendizado. A ideia é mostrar como as partes se conectam. A versão atual é a **V2**; a V1 continua no repositório para comparação.

## Sumário

- [Visão geral](#visão-geral)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Tecnologias necessárias](#tecnologias-necessárias)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Fluxo do projeto](#fluxo-do-projeto)
- [Como adicionar outra rede](#como-adicionar-outra-rede)
- [Problemas comuns](#problemas-comuns)

## Visão geral

A V2 registra a impressão digital (hash) de um documento **por emissor**. 

A ideia central é que o que vale é o par (emissor, hash), não o hash sozinho. Dois emissores podem registrar o mesmo arquivo sem conflito, e a verificação sempre responde a "este arquivo foi registrado por este emissor?".

Na V2 dá para:

- **Verificar um arquivo**: o navegador calcula o hash e envia só o hash para a API. O arquivo não sai do navegador. A tela mostra se está válido, revogado ou não registrado, e de qual emissor.
- **Registrar e revogar documentos**: pela aba *Emissor* (com a MetaMask) e pela API do backend (POST /documentos/:hash/revogar), respectivamente.

As quatro partes principais são:

- **Rede local (`infra/`)**: sobe uma rede Besu em Docker, simulando a blockchain na máquina.
- **Contratos (`contracts/`)**: código Solidity (V1 e V2) e scripts de teste/publicação (deploy).
- **Backend (`backend/`)**: API em Node.js/Express que lê eventos do contrato, monta um índice local e conversa com a rede.
- **Frontend (`frontend/`)**: interface em React para verificar arquivos e registrar pela carteira.

## Estrutura do projeto

```text
.
├── infra/                  # Receita para subir a rede local (Docker + Besu)
│   ├── scripts/            # Scripts: subir, parar e verificar a rede
│   ├── observabilidade/    # Configuração opcional de Prometheus + Grafana
│   └── versions.env        # Versão/commit do start-network usado pela infra
├── contracts/              # Contratos Solidity, testes e deploy (Hardhat)
│   └── contracts/          # RegistroDocumentos.sol (V1) e RegistroDocumentosV2.sol
├── backend/                # API em Node.js/Express
│   ├── src/                # Backend V1
│   └── src/v2/             # API V2, indexador de eventos e consultas
├── frontend/               # Aplicação React + Vite + TypeScript
│   └── src/components/     # VerificarArquivo.tsx e PainelEmissor.tsx (V2)
├── packages/shared/        # "Ponte" entre contrato e aplicações
│   ├── abi/                # ABI dos contratos (V1 e V2)
│   └── deployments/        # Endereço/chainId por rede (ex.: toy.json, toy.v2.json)
├── scripts/                # Scripts auxiliares (smoke, gerar .env do front)
├── docs/                   # Guia de erros
├── .env.example            # Modelo de variáveis de ambiente
└── package.json            # Scripts do projeto (raiz)
```

## Tecnologias necessárias

- **Git**: para clonar e versionar o código.
- **Node.js (LTS)** e **npm**: para instalar dependências e rodar contratos, backend e frontend. (O projeto foi preparado para funcionar bem com Node 20.)
- **Docker + Docker Compose**: para subir a rede Besu local.
- **Navegador com MetaMask**: MetaMask é uma extensão de carteira no navegador. Ela guarda uma conta de teste e pede confirmação quando uma ação precisa gravar dados na blockchain.

> Os comandos deste README são para macOS e Linux. No Windows, use o WSL2.

Ferramentas usadas no código:

- **Solidity + Hardhat** (contratos)
- **Node.js + Express + ethers.js** (backend)
- **React + TypeScript + Vite + ethers.js** (frontend)

## Como rodar o projeto

Os comandos abaixo devem ser executados na raiz do repositório, salvo indicação contrária.

### 1. Preparar o ambiente

```bash
git --version
node -v
npm -v
docker --version
docker compose version
```
- Confere se as ferramentas básicas estão instaladas.

```bash
npm install
```
- Instala as dependências dos workspaces (contratos, backend, frontend e pacotes compartilhados).

```bash
cp .env.example .env
```
- Cria o arquivo `.env` local a partir do modelo.

### 2. Subir a rede local

```bash
npm run infra:up
```
- Sobe a rede toy local (validator, boot e writer) em Docker. Na primeira execução, também prepara a configuração da rede.
- A infra usa a versão do `start-network` fixada em `infra/versions.env` (commit específico, o último no momento em que este projeto foi montado) para manter o comportamento mais estável.

```bash
npm run infra:status
```
- Mostra se a rede está respondendo (chainId, número do bloco e quantidade de pares). O bloco aumentando indica que a rede está produzindo blocos.

Depois do `infra:status`, copiar o `chainId` exibido para `CHAIN_ID_TOY` no `.env`.

Também é necessário preencher `PRIVATE_KEY` no `.env` com uma chave de teste local (usada para assinar/publicar o contrato). Essa chave não deve ser uma chave real.

- O `infra:up` cria a rede local e salva as chaves em `infra/.cache/start-network/.env.configs/nodes/<nome>/key` (geradas localmente, apenas para teste).
- **Não precisa ser necessariamente a do writer.** A `PRIVATE_KEY` é só a conta que assina a transação; o `RPC_TOY` (por padrão o endpoint do writer, `http://127.0.0.1:10003`) é só o nó que recebe/encaminha essa transação. Qualquer conta válida/aceita pela rede toy pode ser usada.
- **Opção prática (padrão deste projeto):** usar a chave do writer, copiando o conteúdo de `infra/.cache/start-network/.env.configs/nodes/writer/key` para `PRIVATE_KEY` no `.env`.

Para registrar documentos pela API V2, preencha também `API_KEY` no `.env` com uma chave inventada (local de teste). Se deixar vazia, a API só faz leituras.

```bash
npm run smoke
```
- Teste de fumaça: confere se a RPC responde, se blocos estão sendo produzidos e se os contratos publicados ainda existem. É o primeiro diagnóstico quando algo não funciona.

### 3. Testar e publicar o contrato

```bash
npm run contratos:testar
```
- Roda os testes dos contratos (V1 e V2) na rede em memória do Hardhat. Serve para validar a lógica sem depender do Docker.

```bash
npm run contratos:deploy:v2:toy
```
- Publica (deploy) o `RegistroDocumentosV2` na rede toy e grava ABI, endereço e bloco do deploy em `packages/shared/` (`abi/RegistroDocumentosV2.json` e `deployments/toy.v2.json`).

```bash
npm run contratos:seed:toy
```
- Cria dados de exemplo: cadastra um emissor local e registra alguns documentos (incluindo um revogado) para testar a verificação.

> Se quiser usar a V1, os comandos são `npm run contratos:deploy:toy` e `npm run front:env`.

### 4. Gerar configuração do frontend e rodar as aplicações

```bash
npm run front:env:v2
```
- Gera/atualiza o arquivo `frontend/.env.local` com o endereço do contrato V2 e a URL da API. Assim o frontend sabe qual contrato e qual rede usar.

```bash
npm run back:v2
```
- Inicia a API V2 em `http://localhost:3000` (com recarregamento automático em desenvolvimento). Ela lê os eventos do contrato para montar um índice local e agilizar as consultas.

Em outro terminal:

```bash
npm run front:dev
```
- Inicia o frontend (Vite). O terminal mostrará o endereço local (normalmente `http://localhost:5173`). A tela abre na aba **Verificar**.

### 5. Configurar a MetaMask (rede toy)

Para registrar documentos pela aba **Emissor**, a MetaMask precisa estar na rede toy e usar uma conta cadastrada como emissor ativo.

1. No MetaMask, adicione uma rede manualmente:
   - **Nome da rede:** RBB Toy Local (ou outro)
   - **RPC URL:** `http://127.0.0.1:10003`
   - **Chain ID:** `648629` (o mesmo de `CHAIN_ID_TOY` no `.env`)
   - **Símbolo da moeda:** ETH

2. Importe a conta de teste que fez o deploy e o seed (admin/emissor padrão):
   - No MetaMask: **Importar conta** (ou "Import account") -> cole a chave privada.
   - Use a chave de `infra/.cache/start-network/.env.configs/nodes/writer/key` (chave local de teste; nunca usar chave real).
   - Essa conta corresponde ao admin/emissor padrão porque o deploy e o seed foram feitos com essa `PRIVATE_KEY`.

3. Conecte essa conta no frontend.

> Se você conectar outra conta, o registro vai falhar com `NaoEEmissor` (a conta não está cadastrada como emissor). Nesse caso, importe/use a conta admin acima ou cadastre a outra chamando `definirEmissor(endereco, nome, true)` com o admin.

### 6. Comandos úteis

```bash
npm run infra:down
```
- Para os containers da rede local, mantendo os dados/configuração.

```bash
npm run contratos:compilar
```
- Compila os contratos Solidity (útil para conferir se o contrato está correto).

```bash
npm run back:test
```
- Roda os testes da API V2 sem precisar de blockchain.

### 7. Métricas (opcional)

```bash
docker network ls
```
- Descobre o nome da rede Docker do toy (algo como `start-network_default`).

```bash
REDE_TOY=<nome-da-rede-do-toy> docker compose -f infra/observabilidade/docker-compose.yml up -d
```
- Sobe o **Prometheus** em `http://localhost:9090` e o **Grafana** em `http://localhost:3001` (login inicial `admin`/`admin`).

Para parar só o Prometheus e o Grafana (sem mexer na rede toy):

```bash
docker compose -f infra/observabilidade/docker-compose.yml down
```

## Fluxo do projeto

1. **A rede local entra no ar**: o Besu roda em Docker e expõe uma RPC (o ponto de conexão usado por aplicações para falar com a rede).
2. **O contrato é preparado**: o código em `contracts/contracts/RegistroDocumentosV2.sol` é compilado e testado.
3. **O contrato é publicado (deploy)**: o Hardhat envia a publicação para a rede toy. Nessa etapa surgem o endereço do contrato, a ABI (o "manual" do contrato) e o bloco do deploy.
4. **Os dados são compartilhados**: o script de deploy grava esses dados em `packages/shared/`, que funciona como ponte entre as partes do projeto. O seed cria emissor e documentos de exemplo.
5. **Backend e frontend usam essa ponte**:
   - o backend V2 lê os eventos desde o bloco do deploy e guarda um índice local (`backend/data/indice-v2.json`). Ele usa o índice para achar os emissores candidatos e confirma cada registro no contrato;
   - o frontend lê o `frontend/.env.local` e usa a ABI/endereço para interagir com o contrato.
6. **Uso pelo navegador**: na aba **Verificar**, o arquivo é transformado em hash no próprio navegador e só o hash vai para a API. Na aba **Emissor**, a MetaMask pede confirmação para registrar. Para consultas, a leitura não precisa de confirmação. A revogação é pela API (POST /documentos/:hash/revogar)

## Como adicionar outra rede

Hoje o projeto está preparado para a rede local `toy`. Para usar outra rede, a ideia geral é: ter uma RPC dessa rede, o chainId correto, uma conta de teste com permissão/saldo conforme a rede, e um arquivo de deploy correspondente.

### Orientação geral

- Ajustar as variáveis no `.env` (RPC, chainId e chave de teste da rede desejada).
- Ajustar a configuração de redes no Hardhat (`contracts/hardhat.config.js`).
- Publicar o contrato na rede escolhida e salvar o endereço/ABI em `packages/shared/deployments/`.
- Gerar o `.env.local` do frontend apontando para a rede correta.

### Exemplo concreto (modelo)

1. No `.env`, adicionar variáveis como:
   - `RPC_NOVA_REDE=http://...`
   - `CHAIN_ID_NOVA_REDE=...`
   - `PRIVATE_KEY=...` (chave de teste da rede)

2. Em `contracts/hardhat.config.js`, adicionar um bloco de rede (exemplo):

```js
novaRede: {
  url: RPC_NOVA_REDE,
  chainId: Number(CHAIN_ID_NOVA_REDE),
  accounts,
  gasPrice: 0, // ajustar conforme a rede
}
```

3. Em `contracts/package.json`, criar um script de deploy para essa rede (seguindo o padrão do `deploy:toy` ou `deploy:v2:toy`) e exportar para um arquivo como `packages/shared/deployments/novaRede.json` (ou `novaRede.v2.json` na V2, com `blocoDeploy`).

4. Ajustar `scripts/gerar-env-front.js` (ou `scripts/gerar-env-front-v2.js`) para ler `RPC_NOVA_REDE` quando `REDE=novaRede`, e gerar o `frontend/.env.local` com os dados corretos.

5. Se necessário, ajustar `backend/src/config.js` (ou `backend/src/v2/config.js`) e `frontend/src/config.ts` para reconhecer o nome da nova rede.

> Dica: manter o padrão `toy` como referência evita erros (mesmo formato de arquivo de deploy e mesmas chaves de configuração).

## Problemas comuns

Se algo falhar ao subir a rede ou conectar as partes, rodar `npm run smoke` e consultar [docs/possiveis_erros.md](docs/possiveis_erros.md). Se o smoke acusar que não há contrato no endereço, a rede foi recriada: refaça o deploy, o seed e `npm run front:env:v2`.
