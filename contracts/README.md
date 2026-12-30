# Contratos

Contrato Solidity `RegistroDocumentosV2` (Hardhat), com testes e scripts de deploy/seed para a rede toy local.

Comandos a partir da raiz do repositório:

```bash
npm run contratos:compilar
npm run contratos:testar
npm run contratos:deploy:v2:toy
npm run contratos:seed:toy
```

O deploy publica `RegistroDocumentosV2` na rede toy e grava a ABI e os dados do deploy em `packages/shared/`.
