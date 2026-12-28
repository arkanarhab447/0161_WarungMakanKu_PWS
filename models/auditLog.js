// Catatan perubahan penting (harga, stok, pembatalan)
module.exports = (sequelize, DataTypes) =>
  sequelize.define("AuditLog", {
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    aksi: { type: DataTypes.STRING(50), allowNull: false },
    nilai_sebelum: { type: DataTypes.STRING(255) },
    nilai_sesudah: { type: DataTypes.STRING(255) }
  }, { tableName: "audit_logs", underscored: true, updatedAt: false });
