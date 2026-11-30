const { ObjectId } = require("mongodb");

const DOCUMENT_COLLECTION = "documents";
const CHUNK_COLLECTION = "document_chunks";

function getDocumentCollection(db) {
  return db.collection(DOCUMENT_COLLECTION);
}

function getChunkCollection(db) {
  return db.collection(CHUNK_COLLECTION);
}

// Save document metadata
async function createDocument(db, documentData) {
  const document = {
    ...documentData,
    status: "processed",
    uploadedAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await getDocumentCollection(db).insertOne(document);

  return {
    _id: result.insertedId,
    ...document,
  };
}

// Save all chunks belonging to a document
async function createDocumentChunks(db, chunks) {
  if (!chunks.length) {
    return [];
  }

  const result = await getChunkCollection(db).insertMany(chunks);

  return result.insertedIds;
}

// Retrieve all documents
async function getAllDocuments(db) {
  return getDocumentCollection(db)
    .find(
      {},
      {
        projection: {
          filePath: 0,
        },
      }
    )
    .sort({ uploadedAt: -1 })
    .toArray();
}

// Retrieve a document and its chunks
async function getDocumentById(db, documentId) {
  if (!ObjectId.isValid(documentId)) {
    throw new Error("Invalid document ID");
  }

  const document = await getDocumentCollection(db).findOne({
    _id: new ObjectId(documentId),
  });

  if (!document) {
    return null;
  }

  const chunks = await getChunkCollection(db)
    .find({ documentId: document._id })
    .sort({ chunkIndex: 1 })
    .toArray();

  return {
    ...document,
    chunks,
  };
}

// Delete document and associated chunks
async function deleteDocument(db, documentId) {
  if (!ObjectId.isValid(documentId)) {
    throw new Error("Invalid document ID");
  }

  const objectId = new ObjectId(documentId);

  await getChunkCollection(db).deleteMany({
    documentId: objectId,
  });

  return getDocumentCollection(db).deleteOne({
    _id: objectId,
  });
}

module.exports = {
  createDocument,
  createDocumentChunks,
  getAllDocuments,
  getDocumentById,
  deleteDocument,
};