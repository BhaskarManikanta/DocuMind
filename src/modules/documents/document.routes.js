const express = require("express");
const router = express.Router();

const upload = require("../../middleware/upload.middleware");
const controller = require("./document.controller");

router.post("/upload", upload.single("file"), controller.uploadDocument);
router.get("/", controller.getAllDocuments);
router.get("/:id", controller.getDocumentById);
router.delete("/:id", controller.deleteDocument);

module.exports = router;