const Sequelize = require("sequelize");
const env = process.env.NODE_ENV || "development";
const config = require("../config/config")[env];

const sequelize = new Sequelize(config.database, config.username, config.password, config);
// Sequelize punya pembaca sendiri untuk DECIMAL, jadi diatur agar menjadi angka
Sequelize.DataTypes.postgres.DECIMAL.parse = parseFloat;

const db = {};

// Ditulis satu per satu agar semua model terbawa saat di-deploy ke Vercel
[
  require("./user"),
  require("./refreshToken"),
  require("./storeProfile"),
  require("./category"),
  require("./menuItem"),
  require("./stockMovement"),
  require("./salesTransaction"),
  require("./transactionItem"),
  require("./auditLog")
].forEach((definisi) => {
  const model = definisi(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
});

Object.values(db).forEach((model) => model.associate && model.associate(db));

db.sequelize = sequelize;
db.Sequelize = Sequelize;

// Buat ekstensi citext (teks tanpa beda huruf besar/kecil) lalu tabel
db.siapkan = async (opsi) => {
  await sequelize.query("CREATE EXTENSION IF NOT EXISTS citext");
  await sequelize.sync(opsi);
};

module.exports = db;
