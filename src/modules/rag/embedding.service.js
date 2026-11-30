const {
  GoogleGenerativeAIEmbeddings,
} = require("@langchain/google-genai");

const {
  GEMINI_API_KEY,
  GEMINI_EMBEDDING_MODEL,
  GEMINI_EMBEDDING_DIMENSIONS,
} = require("../../config/env");

const documentEmbeddingModel = new GoogleGenerativeAIEmbeddings({
  apiKey: GEMINI_API_KEY,
  model: GEMINI_EMBEDDING_MODEL,
  taskType: "RETRIEVAL_DOCUMENT",
  outputDimensionality: GEMINI_EMBEDDING_DIMENSIONS,
  maxConcurrency: 2,
  maxRetries: 3,
});

const queryEmbeddingModel = new GoogleGenerativeAIEmbeddings({
  apiKey: GEMINI_API_KEY,
  model: GEMINI_EMBEDDING_MODEL,
  taskType: "RETRIEVAL_QUERY",
  outputDimensionality: GEMINI_EMBEDDING_DIMENSIONS,
  maxConcurrency: 2,
  maxRetries: 3,
});

async function generateDocumentEmbeddings(chunks) {
  const batchSize = 20;
  const embeddedChunks = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map((chunk) => chunk.content);

    const vectors = await documentEmbeddingModel.embedDocuments(texts);

    if (vectors.length !== batch.length) {
      throw new Error("Embedding count does not match chunk count");
    }

    const results = batch.map((chunk, index) => ({
      ...chunk,
      embedding: vectors[index],
      embeddingModel: GEMINI_EMBEDDING_MODEL,
    }));

    embeddedChunks.push(...results);
  }

  return embeddedChunks;
}

async function generateQueryEmbedding(query) {
  return queryEmbeddingModel.embedQuery(query);
}

module.exports = {
  generateDocumentEmbeddings,
  generateQueryEmbedding,
};