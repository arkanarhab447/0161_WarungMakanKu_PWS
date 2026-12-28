// Riwayat perubahan stok porsi (hanya ditambah, tidak diubah atau dihapus)
module.exports = (sequelize, DataTypes) => {
  const StockMovement = sequelize.define("StockMovement", {
    menu_id: { type: DataTypes.INTEGER, allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    jenis: { type: DataTypes.ENUM("MASUK", "JUAL", "BATAL", "SESUAI"), allowNull: false },
    jumlah: { type: DataTypes.INTEGER, allowNull: false },        // + tambah, - kurang
    stok_sebelum: { type: DataTypes.INTEGER, allowNull: false },
    stok_sesudah: { type: DataTypes.INTEGER, allowNull: false },
    alasan: { type: DataTypes.STRING(255) }
  }, { tableName: "stock_movements", underscored: true, updatedAt: false });

  StockMovement.associate = (db) => {
    StockMovement.belongsTo(db.MenuItem, { foreignKey: "menu_id", as: "menu", onDelete: "RESTRICT" });
    StockMovement.belongsTo(db.User, { foreignKey: "user_id", as: "user", onDelete: "RESTRICT" });
  };
  return StockMovement;
};
