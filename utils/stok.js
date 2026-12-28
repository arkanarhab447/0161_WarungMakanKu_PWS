// Satu-satunya pintu perubahan stok: stok + mutasi selalu tersimpan bersama
const db = require("../models");
const { galat } = require("./response");

// Ambil baris menu dan kunci sampai transaksi database selesai
async function kunciMenu(id, t) {
  const menu = await db.MenuItem.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
  if (!menu) throw galat(404, "Menu tidak ditemukan.");
  return menu;
}

async function mutasi(menu, jenis, jumlah, userId, t, alasan) {
  const sebelum = menu.stok;
  const sesudah = sebelum + jumlah;
  if (sesudah < 0) throw galat(400, `Stok ${menu.nama} tidak cukup (tersedia ${sebelum} porsi)`);
  await menu.update({ stok: sesudah }, { transaction: t });
  await db.StockMovement.create({
    menu_id: menu.id, user_id: userId, jenis, jumlah, alasan,
    stok_sebelum: sebelum, stok_sesudah: sesudah
  }, { transaction: t });
}

const audit = (userId, aksi, sebelum, sesudah, t) =>
  db.AuditLog.create(
    { user_id: userId, aksi, nilai_sebelum: String(sebelum), nilai_sesudah: String(sesudah) },
    { transaction: t }
  );

module.exports = { kunciMenu, mutasi, audit };
