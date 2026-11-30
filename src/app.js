const express = require("express");
const cors = require("cors");

const documentRoutes = require("./modules/documents/document.routes");
const errorMiddleware = require("./middleware/error.middleware");
const ragRoutes = require("./modules/rag/rag.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Mini RAG API is running",
  });
});

app.use("/api/documents", documentRoutes);
app.use("/api/rag", ragRoutes);

app.use(errorMiddleware);

module.exports = app;