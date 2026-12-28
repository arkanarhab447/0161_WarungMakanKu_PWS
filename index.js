if (!process.env.VERCEL) {
  require("dotenv").config();
}
const express = require("express");
const swagger = require("./config/swagger");
const connectDatabase = require("./config/db");

const app = express();

let dbReadyPromise = null;
function ensureDatabase() {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDatabase().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  req.body ||= {};
  next();
});

app.get("/", (req, res) => res.redirect("/api-docs"));
app.get("/api-docs", (req, res) => res.type("html").send(swagger.halaman));
app.get("/api-docs.json", (req, res) => res.json(swagger.spec));

app.use(
  "/api",
  async (req, res, next) => {
    try {
      await ensureDatabase();
      next();
    } catch (err) {
      next(err);
    }
  },
  require("./routes/api")
);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route tidak ditemukan" });
});

app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ success: false, message: "Ukuran file maksimal 2 MB" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Format JSON tidak valid" });
  }
  console.error(err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Terjadi kesalahan server",
  });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  connectDatabase().then(() => {
    app.listen(PORT, "0.0.0.0", () => console.log(`WarungMakanKu API jalan di port ${PORT}`));
  });
}

module.exports = app;
