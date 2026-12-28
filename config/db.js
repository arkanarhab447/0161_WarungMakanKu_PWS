const db = require("../models");

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log("Database connected successfully");

    if (!process.env.VERCEL && process.env.DB_SYNC === "true") {
      await db.siapkan({ alter: process.env.DB_SYNC_ALTER === "true" });
      console.log("Database synchronized");
    }
  } catch (err) {
    console.error("Database connection failed:", err.message);
    if (!process.env.VERCEL) {
      process.exit(1);
    }
    throw err;
  }
}

module.exports = connectDatabase;
