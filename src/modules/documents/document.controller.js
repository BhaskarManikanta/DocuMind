const fs = require("fs/promises");

const documentService = require("./document.service");

const { extractPDFText } = require("./pdf.service");

const {
  createDocumentChunks,
} = require("./chunking.service");

const {
  generateDocumentEmbeddings,
} = require("../rag/embedding.service");

async function removeUploadedFile(filePath) {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("File cleanup failed:", error.message);
    }
  }
}

async function uploadDocument(req, res, next) {
  let filePath;
  let savedDocument;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file",
      });
    }

    filePath = req.file.path;

    // STEP 1: Extract PDF text
    const pdfData = await extractPDFText(filePath);

    // STEP 2: Save document metadata
    savedDocument = await documentService.createDocument(
      req.app.locals.db,
      {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        pageCount: pdfData.pageCount,
        pdfMetadata: pdfData.metadata,
      }
    );

    // STEP 3: Split PDF text into chunks
    const chunks = await createDocumentChunks(
      pdfData.pages,
      savedDocument._id,
      savedDocument.originalName
    );

    if (chunks.length === 0) {
      throw new Error("No text chunks generated from PDF");
    }

    // STEP 4: Generate embeddings using Gemini
    const embeddedChunks =
      await generateDocumentEmbeddings(chunks);

    // STEP 5: Store chunks and embeddings in MongoDB
    await documentService.createDocumentChunks(
      req.app.locals.db,
      embeddedChunks
    );

    res.status(201).json({
      success: true,
      message: "PDF processed and embeddings generated successfully",
      data: {
        documentId: savedDocument._id,
        filename: savedDocument.originalName,
        pageCount: pdfData.pageCount,
        totalChunks: chunks.length,
        embeddedChunks: embeddedChunks.length,
        embeddingDimensions: embeddedChunks[0].embedding.length,
        status: "processed",
      },
    });
  } catch (error) {
    // Remove partially stored data
    if (savedDocument) {
      try {
        await documentService.deleteDocument(
          req.app.locals.db,
          savedDocument._id.toString()
        );
      } catch (cleanupError) {
        console.error(
          "Database cleanup failed:",
          cleanupError.message
        );
      }
    }

    await removeUploadedFile(filePath);

    next(error);
  }
}

async function getAllDocuments(req, res, next) {
  try {
    const documents = await documentService.getAllDocuments(
      req.app.locals.db
    );

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    next(error);
  }
}

async function getDocumentById(req, res, next) {
  try {
    const document = await documentService.getDocumentById(
      req.app.locals.db,
      req.params.id
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const db = req.app.locals.db;

    const document = await documentService.getDocumentById(
      db,
      req.params.id
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    await documentService.deleteDocument(db, req.params.id);

    await removeUploadedFile(document.filePath);

    res.status(200).json({
      success: true,
      message: "Document and associated chunks deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  uploadDocument,
  getAllDocuments,
  getDocumentById,
  deleteDocument,
};