// Baris nota. Nama dan harga disalin agar nota lama tidak berubah
module.exports = (sequelize, DataTypes) => {
  const TransactionItem = sequelize.define("TransactionItem", {
    transaction_id: { type: DataTypes.INTEGER, allowNull: false },
    menu_id: { type: DataTypes.INTEGER, allowNull: false },
    nama: { type: DataTypes.STRING(60), allowNull: false },
    harga_jual: { type: DataTypes.INTEGER, allowNull: false },
    harga_modal: { type: DataTypes.INTEGER },
    jumlah: { type: DataTypes.INTEGER, allowNull: false },
    subtotal: { type: DataTypes.INTEGER, allowNull: false },
    catatan: { type: DataTypes.STRING(100) }
  }, { tableName: "transaction_items", underscored: true, timestamps: false });

  TransactionItem.associate = (db) => {
    TransactionItem.belongsTo(db.MenuItem, { foreignKey: "menu_id", as: "menu", onDelete: "RESTRICT" });
  };
  return TransactionItem;
};
