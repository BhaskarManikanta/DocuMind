const {
  RecursiveCharacterTextSplitter,
} = require("@langchain/textsplitters");

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ["\n\n", "\n", " ", ""],
});

async function createDocumentChunks(pages, documentId, documentName) {
  const chunks = [];

  let globalChunkIndex = 0;

  for (const page of pages) {
    if (!page.content || !page.content.trim()) {
      continue;
    }

    const pageChunks = await textSplitter.splitText(page.content);

    for (const content of pageChunks) {
      chunks.push({
        documentId,
        documentName,
        pageNumber: page.pageNumber,
        chunkIndex: globalChunkIndex,
        content,
        createdAt: new Date(),
      });

      globalChunkIndex++;
    }
  }

  return chunks;
}

module.exports = {
  createDocumentChunks,
};