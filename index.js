const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes/api");
const { spec, halaman } = require("./config/swagger");

const app = express();

app.use(cors());
app.use(express.json());

// Swagger UI & OpenAPI JSON
app.get("/api-docs", (req, res) => {
  res.type("html").send(halaman);
});

app.get("/api-docs.json", (req, res) => {
  res.json(spec);
});

// Routes utama
app.use("/api", apiRoutes);

// 404 fallback (harus paling bawah setelah /api-docs dan /api)
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route tidak ditemukan" });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));
}

module.exports = app;
