require("dotenv").config();
const pg = require("pg");

pg.types.setTypeParser(1700, parseFloat);

const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_DATABASE,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  dialect: "postgres",
  dialectModule: pg,                          // wajib agar pg ikut terbawa di Vercel
  timezone: process.env.DB_TZ || "+07:00",
  dialectOptions: process.env.DB_SSL === "true" ? { ssl: { require: true } } : {},
  pool: { max: 3, min: 0, idle: 10000 },
  logging: false
};

module.exports = { development: base, production: base };
