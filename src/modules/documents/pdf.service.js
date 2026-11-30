const fs = require("fs/promises");
const pdfParse = require("pdf-parse");

async function extractPDFText(filePath) {
  try {
    const fileBuffer = await fs.readFile(filePath);
    const pages = [];

    const result = await pdfParse(fileBuffer, {
      pagerender: async (pageData) => {
        const textContent = await pageData.getTextContent();

        const pageText = textContent.items
          .map((item) => item.str)
          .join(" ")
          .trim();

        pages.push({
          pageNumber: pages.length + 1,
          content: pageText,
        });

        return pageText;
      },
    });

    return {
      pageCount: result.numpages,
      pages,
      metadata: result.info || {},
    };
  } catch (error) {
    throw new Error(`PDF extraction failed: ${error.message}`);
  }
}

module.exports = { extractPDFText };