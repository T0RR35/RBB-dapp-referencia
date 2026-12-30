# Possíveis erros e como resolver

> **Aviso:** este documento foi gerado com apoio de IA. Revise os comandos e valide se fazem sentido para o seu ambiente antes de executar.

Este arquivo reúne problemas comuns ao rodar o projeto localmente e formas práticas de diagnosticar.

## 1) Docker não está rodando

**Sintoma:** comandos como `npm run infra:up` falham com erro de conexão ao Docker.

**Como confirmar:**
```bash
docker --version
docker compose version
```

**Como resolver:** abrir o Docker Desktop e aguardar ficar "running". No Linux, também pode ser necessário permissão para acessar o Docker (`docker.sock`).

---

## 2) `npm run infra:status` não responde

**Sintoma:** mensagem de "SEM RESPOSTA" ou erro de conexão em `http://127.0.0.1:10003`.

**Como confirmar:**
```bash
cd infra/.cache/start-network
docker compose ps -a
docker compose logs --tail 50 writer
```

**O que observar:**
- `Connection refused`: a rede não subiu ou a porta 10003 não está mapeada.
- Containers em `Restarting`: o Besu está falhando ao iniciar (ver próxima seção).

---

## 3) Containers em `Restarting` (genesis inválido no Apple Silicon)

**Sintoma:** `docker compose ps -a` mostra nós reiniciando, e o log indica erro ao carregar `genesis.json`.

**Como confirmar:**
```bash
cd infra/.cache/start-network
docker compose logs --tail 40 validator
head -c 200 .env.configs/genesis.json
```

Se o arquivo começar com `Segmentation fault` (em vez de `{`), o `rbb-cli` falhou ao gerar o genesis (caso comum em Mac com chip Apple ao usar imagem amd64).

**Como resolver (resumo):**
1. Garantir Docker Desktop atualizado.
2. Rebuildar a imagem do `rbb-cli` de forma nativa no ambiente:
   ```bash
   cd infra/.cache/start-network
   ./build.sh
   ```
3. Se a build falhar por `libatomic.so.1`, rebuildar com uma base Node compatível (exemplo):
   ```bash
   docker buildx build \
     --build-arg BESU_VERSION=25.5.0 \
     --build-arg NODE_VERSION=22-bookworm \
     --no-cache \
     --tag=bndes/rbb:latest \
     --network=host .
   ```
4. Regenerar o genesis:
   ```bash
   ./rbb-cli genesis create --validators validator --force
   head -c 200 .env.configs/genesis.json
   ```
5. Subir novamente:
   ```bash
   docker compose up -d
   cd ../..
   npm run infra:status
   ```

> Cuidado: comandos que apagam dados devem ser usados apenas dentro de `infra/.cache`.

---

## 4) Rede sobe, mas `pares` fica 0 ou `bloco` não avança

**Sintoma:** `npm run infra:status` mostra `pares: 0` e o bloco não progride como esperado.

**Causa comum:** banco local de uma tentativa anterior quebrada ou falta de `static-nodes.json` no writer.

**Como resolver (apaga apenas dados locais da rede toy em `infra/.cache`):**
```bash
cd infra/.cache/start-network
docker compose down
rm -rf volumes/boot/database volumes/boot/caches volumes/boot/besu.networks volumes/boot/besu.ports \
       volumes/validator/database volumes/validator/caches volumes/validator/besu.networks volumes/validator/besu.ports \
       volumes/writer/database volumes/writer/caches volumes/writer/besu.networks volumes/writer/besu.ports
cp volumes/validator/static-nodes.json volumes/writer/static-nodes.json
docker compose up -d
```

Depois, conferir com `npm run infra:status`.

---

## 5) `CHAIN_ID_TOY` vazio ou incorreto

**Sintoma:** erros de rede/chainId ao conectar ou fazer deploy.

**Como resolver:**
- Rodar `npm run infra:status`;
- Copiar o valor de `chainId` para `CHAIN_ID_TOY` no `.env`;
- Confirmar que `RPC_TOY` aponta para `http://127.0.0.1:10003`.

---

## 6) Erro no deploy por chave ausente

**Sintoma:** falha ao rodar `npm run contratos:deploy:v2:toy` por falta de `PRIVATE_KEY`.

**Como resolver:** preencher `PRIVATE_KEY` no `.env` com uma chave de teste (somente para ambiente local). Nunca usar chave real.

---

## 7) Rede local foi recriada e o contrato não existe mais

**Sintoma:** após apagar/recriar a rede, o endereço salvo em `packages/shared/deployments/toy.v2.json` não tem mais contrato (o `npm run smoke` acusa isso).

**Como resolver:** refazer o deploy, o seed e a configuração do frontend:
```bash
npm run contratos:deploy:v2:toy
npm run contratos:seed:toy
npm run front:env:v2
```
O backend reconstrói o índice local (`backend/data/indice-v2.json`) a partir do bloco do novo deploy.

---

## 8) Front não conecta ao contrato

**Sintomas comuns:** endereço de contrato vazio, rede errada, ou erro ao enviar transação pela MetaMask.

**Como conferir:**
- `packages/shared/deployments/toy.v2.json` existe e tem `address`;
- `frontend/.env.local` foi gerado com `npm run front:env:v2`;
- a MetaMask está conectada à rede local correta (RPC `http://127.0.0.1:10003` e chainId da toy).

---

## 9) Porta ocupada ou serviço não acessível

**Sintoma:** `infra:up` sobe, mas a RPC não responde na porta esperada.

**Como confirmar:**
```bash
cd infra/.cache/start-network
docker compose ps -a
```

Verificar se a porta `10003` está mapeada para `8545` do writer. Se outra aplicação estiver usando a porta, será necessário ajustar o mapeamento na configuração da infra local e regenerar os templates (com cuidado para não duplicar configurações).
