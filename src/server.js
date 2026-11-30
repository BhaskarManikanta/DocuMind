const app = require("./app");
const connectDB = require("./config/db");
const { PORT } = require("./config/env");

async function startServer() {
  try {
    const db = await connectDB();

    app.locals.db = db;

    app.listen(PORT, () => {
      console.log(`Mini RAG server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();