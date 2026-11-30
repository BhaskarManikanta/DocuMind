const { MongoClient } = require("mongodb");
const { MONGODB_URI } = require("./env");


const client = new MongoClient(MONGODB_URI);

async function connectDB() {
  try {
    await client.connect();

    const database = client.db("mini_rag");

    console.log("MongoDB Atlas connected successfully");

    return database;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;