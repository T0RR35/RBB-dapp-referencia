const { execSync } = require("child_process");

process.env.HARDHAT_IGNITION_CONFIRM_DEPLOYMENT =
  process.env.HARDHAT_IGNITION_CONFIRM_DEPLOYMENT ?? "true";
process.env.HARDHAT_IGNITION_CONFIRM_RESET =
  process.env.HARDHAT_IGNITION_CONFIRM_RESET ?? "true";

execSync(
  "npx hardhat ignition deploy ignition/modules/RegistroDocumentos.js --network toy --reset && npx hardhat run scripts/exportar.js --network toy",
  { stdio: "inherit" }
);
