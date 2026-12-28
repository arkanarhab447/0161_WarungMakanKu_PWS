// Kategori menu, misalnya Makanan dan Minuman
module.exports = (sequelize, DataTypes) =>
  sequelize.define("Category", {
    nama: { type: DataTypes.CITEXT, validate: { len: [1, 50] }, allowNull: false, unique: true }
  }, { tableName: "categories", underscored: true });
