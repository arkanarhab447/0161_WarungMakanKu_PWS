// Akun Pemilik dan Kasir
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    nama: { type: DataTypes.CITEXT, validate: { len: [1, 50] }, allowNull: false, unique: true },
    pin_hash: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.ENUM("PEMILIK", "KASIR"), allowNull: false, defaultValue: "KASIR" },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    gagal_login: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    terkunci_sampai: { type: DataTypes.DATE }
  }, { tableName: "users", underscored: true });

  User.associate = (db) => {
    User.hasMany(db.RefreshToken, { foreignKey: "user_id", onDelete: "CASCADE" });
  };
  return User;
};
