// SPDX-License-Identifier: GPL-3.0-only
pragma solidity ^0.8.24;

/// @title Registro de documentos por hash
/// @notice Guarda quem registrou qual hash e quando. não guarda o documento
contract RegistroDocumentos {

    //strct igual lá do C
    struct Registro {
        address emissor; // quem registrou (address(0) = não existe)
        uint64 quando; // timestamp do bloco
        bool revogado; 
    }

    address public admin; 
    mapping(address => bool) public emissores; // quem pode registrar
    mapping(bytes32 => Registro) private registros; // hash => registro (igual ao HashMap do Java)
    uint256 public totalRegistros; // contador de registros feitos

    // eventos 
    event EmissorAlterado(address indexed conta, bool autorizado);
    event DocumentoRegistrado(bytes32 indexed hash, address indexed emissor);
    event DocumentoRevogado(bytes32 indexed hash, address indexed por);

    // erros customizados 
    error NaoEAdmin(address quem);
    error NaoEEmissor(address quem);
    error HashVazio();
    error JaRegistrado(bytes32 hash);
    error NaoRegistrado(bytes32 hash);
    error EnderecoInvalido();

    constructor() {
        admin = msg.sender; // quem publica vira admin
        emissores[msg.sender] = true;  // e tbm pode emitir
        emit EmissorAlterado(msg.sender, true);
    }

    // Administracao 
    function definirEmissor(address conta, bool autorizado) external {
        if (msg.sender != admin) revert NaoEAdmin(msg.sender);
        if (conta == address(0)) revert EnderecoInvalido();
        emissores[conta] = autorizado;
        emit EmissorAlterado(conta, autorizado);
    }

    // Escrita 
    function registrar(bytes32 hash) external {
        if (!emissores[msg.sender]) revert NaoEEmissor(msg.sender);
        if (hash == bytes32(0)) revert HashVazio();
        if (registros[hash].emissor != address(0)) revert JaRegistrado(hash);

        registros[hash] = Registro({
            emissor: msg.sender,
            quando: uint64(block.timestamp),
            revogado: false
        });
        totalRegistros++;

        emit DocumentoRegistrado(hash, msg.sender);
    }

    function revogar(bytes32 hash) external {
        Registro storage r = registros[hash]; // ponteiro para o registro que está na storage 
        if (r.emissor == address(0)) revert NaoRegistrado(hash);
        if (msg.sender != r.emissor && msg.sender != admin) revert NaoEAdmin(msg.sender);

        r.revogado = true;
        emit DocumentoRevogado(hash, msg.sender);
    }

    // Leitura 
    function existe(bytes32 hash) external view returns (bool) {
        return registros[hash].emissor != address(0);
    }

    function consultar(bytes32 hash) external view returns (address emissor, uint64 quando, bool revogado){
        Registro memory r = registros[hash]; // copia em memoria (só leitura)
        if (r.emissor == address(0)) revert NaoRegistrado(hash);
        return (r.emissor, r.quando, r.revogado);
    }

    function valido(bytes32 hash) external view returns (bool) {
        Registro memory r = registros[hash];
        if (r.emissor != address(0) && r.revogado == false) return true;

        return false;
    }
}