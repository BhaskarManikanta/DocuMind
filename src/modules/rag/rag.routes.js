const express = require("express");

const {
  askQuestion,
} = require("./rag.controller");

const router = express.Router();

// Ask a question about uploaded PDFs.
router.post("/ask", askQuestion);

module.exports = router;