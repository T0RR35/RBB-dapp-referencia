# RBB DApp de Referência

Projeto simples e local para estudo. Uma aplicação descentralizada (dApp) pequena, com rede blockchain rodando na própria máquina, contrato inteligente, backend e frontend, etc.

> **Status:** este repositório serve como base de aprendizado. A ideia é mostrar como as partes se conectam

## Sumário

- [Visão geral](#visão-geral)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Tecnologias necessárias](#tecnologias-necessárias)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Fluxo do projeto](#fluxo-do-projeto)
- [Como adicionar outra rede](#como-adicionar-outra-rede)
- [Problemas comuns](#problemas-comuns)

## Visão geral

O projeto registra um hash de um documento em um contrato na rede local. O documento em si não fica na blockchain, apenas seu hash e algumas informações do registro.

As quatro partes principais são:

- **Rede local (`infra/`)**: sobe uma rede Besu em Docker, simulando a blockchain na máquina.
- **Contratos (`contracts/`)**: código Solidity e scripts de teste/publicação (deploy).
- **Backend (`backend/`)**: API em Node.js/Express que conversa com o contrato.
- **Frontend (`frontend/`)**: interface em React para consultar e registrar pelo navegador.

## Estrutura do projeto

```text
.
├── infra/                  # Receita para subir a rede local (Docker + Besu)
│   ├── scripts/            # Scripts: subir, parar e verificar a rede
│   └── versions.env        # Versão/commit do start-network usado pela infra
├── contracts/              # Contrato Solidity, testes e deploy (Hardhat)
│   └── contracts/          # RegistroDocumentos.sol
├── backend/                # API em Node.js/Express
│   └── src/                # Servidor, validação e leitura de eventos
├── frontend/               # Aplicação React + Vite + TypeScript
│   └── src/                # Telas/componentes e integração com a carteira
├── packages/shared/        # "Ponte" entre contrato e aplicações
│   ├── abi/                # ABI do contrato (manual das funções do contrato)
│   └── deployments/        # Endereço/chainId por rede (ex.: toy.json)
├── scripts/                # Scripts auxiliares (ex.: gerar .env do front)
├── docs/                   # Anotações e guia de erros
├── .env.example            # Modelo de variáveis de ambiente
└── package.json            # Scripts do projeto (raiz)
```

## Tecnologias necessárias

- **Git**: para clonar e versionar o código.
- **Node.js (LTS)** e **npm**: para instalar dependências e rodar contratos, backend e frontend. (O projeto foi preparado para funcionar bem com Node 20.)
- **Docker + Docker Compose**: para subir a rede Besu local.
- **Navegador com MetaMask**: MetaMask é uma extensão de carteira no navegador. Ela guarda uma conta de teste e pede confirmação quando uma ação precisa gravar dados na blockchain.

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

### 3. Testar e publicar o contrato

```bash
npm run contratos:testar
```
- Roda os testes do contrato na rede em memória do Hardhat. Serve para validar a lógica sem depender do Docker.

```bash
npm run contratos:deploy:toy
```
- Publica (deploy) o contrato na rede toy e exporta os dados do contrato para `packages/shared/` (ABI e endereço).

### 4. Gerar configuração do frontend e rodar as aplicações

```bash
npm run front:env
```
- Gera o arquivo `frontend/.env.local` com base no deploy da rede toy. Assim o frontend sabe qual contrato e qual rede usar.

```bash
npm run back:dev
```
- Inicia a API do backend em `http://localhost:3000` (com recarregamento automático em desenvolvimento).

Em outro terminal:

```bash
npm run front:dev
```
- Inicia o frontend (Vite). O terminal mostrará o endereço local (normalmente `http://localhost:5173`).

### 5. Configurar a MetaMask (rede toy)

Para registrar documentos pelo frontend, a MetaMask precisa estar na rede toy e usar uma conta autorizada como emissor.

1. No MetaMask, adicione uma rede manualmente:
   - **Nome da rede:** RBB Toy Local (ou outro)
   - **RPC URL:** `http://127.0.0.1:10003`
   - **Chain ID:** `648629` (o mesmo de `CHAIN_ID_TOY` no `.env`)
   - **Símbolo da moeda:** ETH

2. Importe a conta de teste que fez o deploy (admin/emissor padrão):
   - No MetaMask: **Importar conta** (ou "Import account") -> cole a chave privada.
   - Use a chave de `infra/.cache/start-network/.env.configs/nodes/writer/key` (chave local de teste; nunca usar chave real).
   - Essa conta corresponde ao admin/emissor padrão porque o deploy foi feito com essa `PRIVATE_KEY`.

3. Conecte essa conta no frontend.

> Se você conectar outra conta, o registro vai falhar com `NaoEEmissor` (a conta não está autorizada no contrato). Nesse caso, importe/use a conta admin acima ou autorize a outra conta chamando `definirEmissor(endereco, true)` com o admin.

### 6. Comandos úteis

```bash
npm run infra:down
```
- Para os containers da rede local, mantendo os dados/configuração.

```bash
npm run contratos:compilar
```
- Compila os contratos Solidity (útil para conferir se o contrato está correto).

## Fluxo do projeto

1. **A rede local entra no ar**: o Besu roda em Docker e expõe uma RPC (o ponto de conexão usado por aplicações para falar com a rede).
2. **O contrato é preparado**: o código em `contracts/contracts/RegistroDocumentos.sol` é compilado e testado.
3. **O contrato é publicado (deploy)**: o Hardhat envia a publicação para a rede toy. Nessa etapa surgem o endereço do contrato e a ABI. A ABI é o "manual" do contrato: ela descreve quais funções existem e como chamá-las.
4. **Os dados são compartilhados**: o script de deploy/exportação grava o endereço e a ABI em `packages/shared/`, que funciona como ponte entre as partes do projeto.
5. **Backend e frontend usam essa ponte**: 
   - o backend lê a configuração e se conecta à rede pela RPC para consultar dados, registrar hashes e ouvir eventos;
   - o frontend lê o `frontend/.env.local` e usa a ABI/endereço para interagir com o contrato.
6. **Uso pelo navegador**: para ações que gravam na blockchain, a MetaMask pede confirmação da transação. Para consultas, a leitura pode ser feita sem esse passo de gravação.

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

3. Em `contracts/package.json`, criar um script de deploy para essa rede (seguindo o padrão do `deploy:toy`) e exportar para um arquivo como `packages/shared/deployments/novaRede.json`.

4. Ajustar `scripts/gerar-env-front.js` (ou criar uma variação) para ler `RPC_NOVA_REDE` quando `REDE=novaRede`, e gerar o `frontend/.env.local` com os dados corretos.

5. Se necessário, ajustar `backend/src/config.js` e `frontend/src/config.ts` para reconhecer o nome da nova rede.

> Dica: manter o padrão `toy` como referência evita erros (mesmo formato de arquivo de deploy e mesmas chaves de configuração).

## Problemas comuns

Se algo falhar ao subir a rede ou conectar as partes, consultar [docs/possiveis_erros.md](docs/possiveis_erros.md). Esse guia inclui casos comuns, como Docker parado, containers reiniciando, chainId incorreto e problemas de configuração do frontend.
