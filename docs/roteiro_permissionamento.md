# Roteiro de permissionamento (toy)

> **Aviso:** este roteiro foi preparado com apoio de IA e com base no roteiro da RBB. Use em ambiente local/toy. Revise cada comando antes de executar.

Este documento complementa o script `infra/scripts/toy-permissionamento.sh` (tópico 8.2). O objetivo é registrar o fluxo de permissionamento da rede toy e os pontos que exigem atenção.

## O que o script já automatiza

O script `infra/scripts/toy-permissionamento.sh`:
- confirma que a rede toy existe (`infra/.cache/start-network`);
- descobre o **IP do container do validator dinamicamente** com `docker inspect` (o IP pode mudar);
- clona os repositórios necessários em `infra/.cache/`:
  - `RBBNet/Permissionamento`
  - `RBBNet/scripts-permissionamento`
- imprime os próximos passos manuais com o endpoint RPC sugerido.

Isso evita editar IP manualmente e mantém os clones dentro de `infra/.cache/`.

## Pré-requisitos

- Rede toy no ar (`npm run infra:up`).
- `chainId` da toy conhecido (`npm run infra:status`).
- Docker/Docker Compose funcionando.
- Ferramentas necessárias pelos repositórios de permissionamento (ex.: `yarn`/`npm`, conforme cada etapa).

## Fluxo (resumo)

### 1) Gen01 (Permissionamento)

1. Entrar em `infra/.cache/Permissionamento/gen01`.
2. Instalar dependências (`yarn install`).
3. Criar `.env` a partir do template do projeto.
4. Preencher principalmente:
   - `BESU_NODE_PERM_ENDPOINT=http://<IP_DO_VALIDATOR>:8545` (obter pelo script)
   - `CHAIN_ID` da rede toy
   - endereços/contas de teste do template (somente ambiente local)
5. Executar deploy (`yarn deploy --network besu`).
6. Subir boot/writer e reiniciar validator se necessário.

### 2) Gen02

1. Entrar em `infra/.cache/Permissionamento/gen02`.
2. Instalar dependências (`npm install`).
3. Criar `.env` e `deploy/parameters-toy.json` conforme roteiro.
4. Executar `npm run local-deploy-gen02`.

### 3) Permitir nós antes de migrar para gen02

1. Entrar em `infra/.cache/scripts-permissionamento`.
2. Instalar dependências (`npm install`).
3. Configurar `.env` (RPC, endereços de contratos, admin, chave de teste).
4. Executar `node node-rules-v2.js addLocalNode ...` para os nós necessários.
5. Executar `node util/repoint-rules.js`.

## Pontos de atenção

### IP do validator muda
O IP do container Docker pode mudar entre subidas. Não fixar IP manualmente no roteiro; usar o valor obtido dinamicamente pelo script (ou por `docker inspect`).

### Permissão de contas (não só nós)
O roteiro oficial mostra como incluir **nós** (`addLocalNode`). Para o deploy do dApp funcionar com permissionamento ativo, também pode ser necessário permitir a **conta** usada na `PRIVATE_KEY` (regras de conta/account rules).

Como o comando exato depende da versão/scripts disponíveis no `scripts-permissionamento`, validar no README desse repositório ou com a equipe qual é o procedimento correto para liberar a conta. Depois de validar, registrar aqui:
- comando usado;
- parâmetros;
- resultado observado (conta conseguiu ou não fazer deploy/transação).

## O que foi validado neste repo

- Criação do script `infra/scripts/toy-permissionamento.sh` com:
  - clones em `infra/.cache/`;
  - detecção dinâmica do IP do validator;
  - checklist dos passos manuais.
- Registro deste roteiro em `docs/roteiro_permissionamento.md`.

A execução completa do fluxo gen01/gen02 depende da configuração local da rede toy e das credenciais/chaves de teste usadas no ambiente. Por isso, os comandos de deploy/migração devem ser executados e confirmados no ambiente local, e o resultado deve ser anotado neste documento.
