// Tabel pendukung agar refresh token bisa dicabut saat logout
module.exports = (sequelize, DataTypes) => {
  const RefreshToken = sequelize.define("RefreshToken", {
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    token_hash: { type: DataTypes.STRING(64), allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    revoked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, { tableName: "refresh_tokens", underscored: true, updatedAt: false });

  RefreshToken.associate = (db) => {
    RefreshToken.belongsTo(db.User, { foreignKey: "user_id", as: "user" });
  };
  return RefreshToken;
};
