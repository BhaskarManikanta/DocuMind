const dotenv = require("dotenv");

dotenv.config();

const requiredVariables = [
  "MONGODB_URI",
  "GEMINI_API_KEY",
  "GEMINI_EMBEDDING_MODEL",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

module.exports = {
  PORT: process.env.PORT || 5000,

  MONGODB_URI: process.env.MONGODB_URI,

  GEMINI_API_KEY: process.env.GEMINI_API_KEY,

  GEMINI_CHAT_MODEL:
    process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash",

  GEMINI_EMBEDDING_MODEL:
    process.env.GEMINI_EMBEDDING_MODEL,

  GEMINI_EMBEDDING_DIMENSIONS:
    Number(process.env.GEMINI_EMBEDDING_DIMENSIONS || 768),
};