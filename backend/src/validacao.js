const { isHexString } = require("ethers");

function validarHash(valor) {
    return typeof valor === "string" && isHexString(valor, 32);
}

module.exports = { validarHash };
