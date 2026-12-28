// Profil warung (hanya 1 baris), dipakai sebagai kop struk
module.exports = (sequelize, DataTypes) =>
  sequelize.define("StoreProfile", {
    nama_warung: { type: DataTypes.STRING(100), allowNull: false },
    alamat: { type: DataTypes.STRING(255) },
    telepon: { type: DataTypes.STRING(20) }
  }, { tableName: "store_profile", underscored: true });
