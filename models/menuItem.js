// Daftar menu. Stok dihitung dalam porsi
module.exports = (sequelize, DataTypes) => {
  const MenuItem = sequelize.define("MenuItem", {
    kode: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    nama: { type: DataTypes.CITEXT, validate: { len: [1, 60] }, allowNull: false },
    category_id: { type: DataTypes.INTEGER, allowNull: false },
    harga_jual: { type: DataTypes.INTEGER, allowNull: false },
    harga_modal: { type: DataTypes.INTEGER },
    stok: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    stok_minimum: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    deskripsi: { type: DataTypes.STRING(255) },
    foto_path: { type: DataTypes.STRING(255) },
    foto: { type: DataTypes.BLOB },
    foto_tipe: { type: DataTypes.STRING(20) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: "menu_items",
    underscored: true,
    defaultScope: { attributes: { exclude: ["foto", "foto_tipe"] } },
    indexes: [{ unique: true, fields: ["nama", "category_id"] }]
  });

  MenuItem.associate = (db) => {
    MenuItem.belongsTo(db.Category, { foreignKey: "category_id", as: "kategori", onDelete: "RESTRICT" });
  };
  return MenuItem;
};
