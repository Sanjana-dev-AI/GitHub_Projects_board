const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, ".env");
const envContents = fs.readFileSync(envPath, "utf8");
const passphraseLine = envContents
  .split(/\r?\n/)
  .find((line) => line.startsWith("OWNER_PASSPHRASE="));

if (!passphraseLine) {
  throw new Error("OWNER_PASSPHRASE is missing from .env.");
}

const passphrase = passphraseLine.slice("OWNER_PASSPHRASE=".length).trim();
if (!passphrase) {
  throw new Error("OWNER_PASSPHRASE cannot be empty.");
}

const config = `window.PORTFOLIO_OWNER_PASSPHRASE = ${JSON.stringify(passphrase)};\n`;
fs.writeFileSync(path.join(__dirname, "config.js"), config, "utf8");
console.log("Generated config.js from .env.");
