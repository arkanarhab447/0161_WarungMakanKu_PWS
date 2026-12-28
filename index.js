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

app.use("/api", async (req, res, next) => {
  try {
    await ensureDatabase();
    next();
  } catch (err) {
    next(err);
  }
}, require("./routes/api"));
