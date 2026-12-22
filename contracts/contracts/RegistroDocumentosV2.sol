// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Registro de documentos V2
/// @notice Guarda hashes de documentos, separadas por emissor
contract RegistroDocumentosV2 {
    struct Registro {
        uint64 registradoEm; // timestamp 
        uint64 revogadoEm; // se = 0 entao nao revogado
        bytes32 categoria; // ex: diploma
        bytes32 substituidoPor; // hash do documento novo, se foi substituido
    }

    struct Emissor {
        bool ativo;
        string nome;
    }

    // variaveis de estado
    uint256 public constant MAX_LOTE = 100;

    address public admin;
    address public adminPendente;

    mapping(address => Emissor) private _emissores;
    // namespace: emissor => (hash => registro)
    mapping(address => mapping(bytes32 => Registro)) private _registros;

    // eventos
    event EmissorDefinido(address indexed emissor, string nome, bool ativo);
    event DocumentoRegistrado(address indexed emissor, bytes32 indexed hash, bytes32 categoria);
    event DocumentoRevogado(address indexed emissor, bytes32 indexed hash, string motivo);
    event AdminProposto(address indexed atual, address indexed proposto);
    event AdminTransferido(address indexed anterior, address indexed novo);

    // erros
    error NaoEAdmin(address quem);
    error NaoEAdminPendente(address quem);
    error NaoEEmissor(address quem);
    error EnderecoZero();
    error HashInvalido();
    error JaRegistrado(address emissor, bytes32 hash);
    error NaoExiste(address emissor, bytes32 hash);
    error JaRevogado(address emissor, bytes32 hash);
    error LoteVazio();
    error LoteGrande(uint256 recebido, uint256 maximo);

    // modifiers
    modifier apenasAdmin() {
        if (msg.sender != admin) revert NaoEAdmin(msg.sender);
        _; 
    }

    modifier apenasEmissorAtivo() {
        if (!_emissores[msg.sender].ativo) revert NaoEEmissor(msg.sender);
        _;
    }


    constructor(address admin_) {
        if (admin_ == address(0)) revert EnderecoZero();
        admin = admin_;
        emit AdminTransferido(address(0), admin_);
    }

    /// @notice cadastra, atualiza ou desativa um emissor
    function definirEmissor(address emissor, string calldata nome, bool ativo) external apenasAdmin {
        if (emissor == address(0)) revert EnderecoZero();
        Emissor storage e = _emissores[emissor];
        e.ativo = ativo;
        e.nome = nome;
        emit EmissorDefinido(emissor, nome, ativo);
    }

    function proporAdmin(address novo) external apenasAdmin {
        if (novo == address(0)) revert EnderecoZero();
        adminPendente = novo;
        emit AdminProposto(admin, novo);
    }

    function aceitarAdmin() external{
        if (adminPendente == address(0)) revert EnderecoZero();
        if (adminPendente != msg.sender) revert NaoEAdminPendente(msg.sender);
        emit AdminTransferido(admin, adminPendente);
        admin = adminPendente;
        adminPendente = address(0);
    }

    function registrar(bytes32 hash, bytes32 categoria) external apenasEmissorAtivo {
        _registrar(msg.sender, hash, categoria);
    }

    function registrarLote(bytes32[] calldata hashes, bytes32 categoria) external apenasEmissorAtivo {
        if (hashes.length == 0) revert LoteVazio();
        if (hashes.length > MAX_LOTE) revert LoteGrande(hashes.length, MAX_LOTE);
        for (uint256 i = 0; i < hashes.length; i++) {
            _registrar(msg.sender, hashes[i], categoria);
        }
    }

    function revogar(bytes32 hash, string calldata motivo) external {
        Registro storage r = _registros[msg.sender][hash];
        if (r.registradoEm == 0) revert NaoExiste(msg.sender, hash);
        if (r.revogadoEm != 0) revert JaRevogado(msg.sender, hash);
        r.revogadoEm = uint64(block.timestamp);
        emit DocumentoRevogado(msg.sender, hash, motivo);
    }

    function substituir(bytes32 antigo, bytes32 novo, bytes32 categoria, string calldata motivo) external apenasEmissorAtivo {
        Registro storage r = _registros[msg.sender][antigo];
        if (r.registradoEm == 0) revert NaoExiste(msg.sender, antigo);
        if (r.revogadoEm != 0) revert JaRevogado(msg.sender, antigo);
        _registrar(msg.sender, novo, categoria);  
        r.revogadoEm = uint64(block.timestamp);
        r.substituidoPor = novo;
        emit DocumentoRevogado(msg.sender, antigo, motivo);
    }

    // VIEWS
    function consultar(address emissor, bytes32 hash) external view returns (Registro memory) {
        return _registros[emissor][hash];
    }

    function valido(address emissor, bytes32 hash) external view returns (bool) {
        Registro storage r = _registros[emissor][hash];
        return r.registradoEm != 0 && r.revogadoEm == 0;
    }

    function dadosEmissor(address quem) external view returns (bool ativo, string memory nome) {
        Emissor storage e = _emissores[quem];
        return (e.ativo, e.nome);
    }

    function _registrar(address quem, bytes32 hash, bytes32 categoria) internal {
        if (hash == bytes32(0)) revert HashInvalido();
        Registro storage r = _registros[quem][hash];
        if (r.registradoEm != 0) revert JaRegistrado(quem, hash);
        r.registradoEm = uint64(block.timestamp);
        r.categoria = categoria;
        emit DocumentoRegistrado(quem, hash, categoria);
    }
}
