const { ChatGoogle } = require("@langchain/google");

const {
  GEMINI_API_KEY,
  GEMINI_CHAT_MODEL,
} = require("../../config/env");

const chatModel = new ChatGoogle({
  model: GEMINI_CHAT_MODEL,
  apiKey: GEMINI_API_KEY,
  temperature: 0.2,
  maxOutputTokens: 2048,
  maxRetries: 3,
});

async function generateAnswer(prompt) {
  const response = await chatModel.invoke(prompt);

  // Gemini normally returns text, but LangChain can also
  // represent message content as an array of content blocks.
  if (typeof response.content === "string") {
    return response.content;
  }

  if (Array.isArray(response.content)) {
    return response.content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block.type === "text") return block.text || "";
        return "";
      })
      .join("");
  }

  return "";
}

module.exports = {
  generateAnswer,
};