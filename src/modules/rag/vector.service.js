const { ObjectId } = require("mongodb");
const { generateQueryEmbedding } = require("./embedding.service");

const VECTOR_INDEX_NAME = "default";

async function searchSimilarChunks(
  db,
  { question, documentId, limit = 5 }
) {
  if (!question || !question.trim()) {
    throw new Error("A search question is required");
  }

  const queryVector = await generateQueryEmbedding(question);

  const vectorSearchStage = {
    index: VECTOR_INDEX_NAME,
    path: "embedding",
    queryVector,
    numCandidates: Math.max(limit * 20, 100),
    limit,
  };

  if (documentId) {
    if (!ObjectId.isValid(documentId)) {
      throw new Error("Invalid document ID");
    }

    vectorSearchStage.filter = {
      documentId: { $eq: new ObjectId(documentId) },
    };
  }

  const pipeline = [
    {
      $vectorSearch: vectorSearchStage,
    },
    {
      $project: {
        _id: 1,
        content: 1,
        documentId: 1,
        documentName: 1,
        pageNumber: 1,
        chunkIndex: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ];

  return db
    .collection("document_chunks")
    .aggregate(pipeline)
    .toArray();
}

module.exports = {
  searchSimilarChunks,
};