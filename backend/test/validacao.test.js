const test = require("node:test");
const assert = require("node:assert");
const { validarHash } = require("../src/validacao");

test("aceita bytes32", () => {
  assert.strictEqual(validarHash("0x" + "ab".repeat(32)), true);
});

test("recusa tamanho errado", () => {
  assert.strictEqual(validarHash("0x1234"), false);
});

test("recusa texto sem 0x", () => {
  assert.strictEqual(validarHash("ab".repeat(32)), false);
});
