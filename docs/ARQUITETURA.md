# Arquitetura

## Verificar um arquivo

```mermaid
sequenceDiagram
    participant P as Pessoa
    participant F as Frontend (React)
    participant B as Backend (Express)
    participant I as Índice (JSON)
    participant N as Nó Besu (writer)
    participant C as Contrato V2

    P->>F: escolhe um arquivo
    F->>F: calcula keccak256 (no navegador)
    F->>B: GET /documentos/:hash
    B->>I: quais emissores têm esse hash?
    I-->>B: lista de candidatos
    B->>N: eth_call consultar(emissor, hash)
    N->>C: executa (somente leitura)
    C-->>B: registro (datas, revogação)
    B-->>F: emissor, data, válido ou revogado
    F-->>P: selo na tela
```

## Registrar um documento (pela MetaMask)

```mermaid
sequenceDiagram
    participant E as Emissor
    participant F as Frontend
    participant M as MetaMask
    participant N as Nó Besu (writer)
    participant V as Validator
    participant C as Contrato V2

    E->>F: escolhe o arquivo e a categoria
    F->>F: calcula o hash
    F->>M: pede assinatura de registrar(hash, categoria)
    M->>E: mostra a transação para confirmar
    E->>M: confirma
    M->>N: envia a transação assinada
    N->>V: repassa para a fila de transações
    V->>C: inclui no próximo bloco (~10 s) e executa
    C-->>N: evento DocumentoRegistrado no recibo
```

## Registrar pela API com chave

```mermaid
sequenceDiagram
    participant S as Sistema cliente
    participant B as Backend
    participant N as Nó Besu (writer)
    participant C as Contrato V2

    S->>B: POST /documentos (x-api-key, hash)
    B->>B: confere a chave de API
    B->>N: envia registrar(hash) assinada com PRIVATE_KEY
    N->>C: inclui no bloco e executa
    C-->>B: recibo (bloco, tx)
    B-->>S: 201 {hash, tx, bloco}
```
