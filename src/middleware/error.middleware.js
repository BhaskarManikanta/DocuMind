const multer = require("multer");

function errorMiddleware(error, req, res, next) {
  console.error(error);

  if (error instanceof multer.MulterError) {
    const statusCode =
      error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }

  res.status(500).json({
    success: false,
    message: error.message || "Internal server error",
  });
}

module.exports = errorMiddleware;