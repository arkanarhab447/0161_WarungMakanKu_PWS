const { Op, Transaction } = require("sequelize");
const db = require("../models");
const { ok, fail, galat, handleError } = require("../utils/response");
const { porsi, hariIni, rentang } = require("../utils/validasi");
const { kunciMenu, mutasi, audit } = require("../utils/stok");
const { SalesTransaction, TransactionItem, User, StoreProfile } = db;

const METODE = ["TUNAI", "TRANSFER", "QRIS"];
const PESANAN = ["DINE_IN", "TAKEAWAY"];
const include = [
  { model: User, as: "kasir", attributes: ["id", "nama"] },
  { model: TransactionItem, as: "items" }
];
const opsi = { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED };

// harga_modal hanya untuk Pemilik
function format(trx, role) {
  const j = trx.toJSON();
  if (role !== "PEMILIK") j.items?.forEach((i) => delete i.harga_modal);
  return j;
}

// Gabungkan menu yang sama dengan catatan yang sama
function gabung(items) {
  if (!Array.isArray(items) || items.length === 0) throw galat(400, "Keranjang kosong.");
  const peta = new Map();
  for (const i of items) {
    const id = Number(i?.menu_id);
    if (!Number.isInteger(id) || !porsi(i.jumlah) || i.jumlah < 1) {
      throw galat(400, "Item tidak valid (jumlah minimal 1 porsi).");
    }
    const catatan = String(i.catatan || "").trim() || null;
    if (catatan && catatan.length > 100) throw galat(400, "Catatan maksimal 100 karakter.");
    const kunci = `${id}|${catatan || ""}`;
    const lama = peta.get(kunci);
    peta.set(kunci, { id, catatan, jumlah: (lama?.jumlah || 0) + i.jumlah });
  }
  // Urut menurut id agar penguncian baris selalu searah
  return [...peta.values()].sort((a, b) => a.id - b.id);
}

async function createTransaksi(req, res) {
  try {
    const { items, diskon = 0, metode, uang_diterima, jenis_pesanan = "DINE_IN", nomor_meja } = req.body;
    const keranjang = gabung(items);
    if (!METODE.includes(metode)) return fail(res, 400, "Metode harus TUNAI, TRANSFER, atau QRIS.");
    if (!PESANAN.includes(jenis_pesanan)) return fail(res, 400, "Jenis pesanan harus DINE_IN atau TAKEAWAY.");
    if (!Number.isInteger(diskon) || diskon < 0) return fail(res, 400, "Diskon tidak valid.");
    if (diskon > 0 && req.user.role !== "PEMILIK") return fail(res, 403, "Kasir tidak bisa memberi diskon.");

    const id = await db.sequelize.transaction(opsi, async (t) => {
      // Kunci profil warung: nomor transaksi harian dibuat satu per satu
      const warung = await StoreProfile.findOne({ transaction: t, lock: t.LOCK.UPDATE });
      if (!warung) throw galat(400, "Warung belum disiapkan.");

      const baris = [];
      const menus = new Map();
      for (const { id: menuId, jumlah, catatan } of keranjang) {
        const m = menus.get(menuId) || (await kunciMenu(menuId, t));
        menus.set(menuId, m);
        if (!m.is_active) throw galat(400, `${m.nama} sudah diarsipkan.`);
        baris.push({ m, jumlah, catatan, subtotal: m.harga_jual * jumlah });
      }
      const belanja = baris.reduce((s, x) => s + x.subtotal, 0);
      if (diskon > belanja) throw galat(400, "Diskon melebihi total belanja.");
      const total = belanja - diskon;
      const bayar = metode === "TUNAI" ? uang_diterima : total;
      if (!Number.isInteger(bayar) || bayar < total) throw galat(400, "Uang diterima kurang dari total.");

      const prefix = `TRX-${hariIni().replaceAll("-", "")}-`;
      const akhir = await SalesTransaction.findOne({
        where: { nomor: { [Op.like]: `${prefix}%` } }, order: [["id", "DESC"]], transaction: t
      });
      const urut = akhir ? Number(akhir.nomor.slice(prefix.length)) + 1 : 1;

      const trx = await SalesTransaction.create({
        nomor: prefix + String(urut).padStart(4, "0"), kasir_id: req.user.id,
        jenis_pesanan, nomor_meja: jenis_pesanan === "DINE_IN" ? nomor_meja : null,
        diskon, total, metode, uang_diterima: bayar, kembalian: bayar - total
      }, { transaction: t });

      for (const { m, jumlah, catatan, subtotal } of baris) {
        await TransactionItem.create({
          transaction_id: trx.id, menu_id: m.id, nama: m.nama,
          harga_jual: m.harga_jual, harga_modal: m.harga_modal, jumlah, subtotal, catatan
        }, { transaction: t });
        await mutasi(m, "JUAL", -jumlah, req.user.id, t, trx.nomor);
      }
      return trx.id;
    });

    const trx = await SalesTransaction.findByPk(id, { include });
    return ok(res, format(trx, req.user.role), "Transaksi tersimpan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function getAllTransaksi(req, res) {
  try {
    const { dari, sampai, q } = req.query;
    const where = {};
    if (q) where.nomor = { [Op.iLike]: `%${q}%` };
    if (dari || sampai || !q) {                                    // default hari ini
      const r = rentang(dari || sampai, sampai);
      where.created_at = { [Op.between]: [r.awal, r.akhir] };
    }
    const rows = await SalesTransaction.findAll({ where, order: [["id", "DESC"]] });
    return ok(res, rows);
  } catch (err) {
    return handleError(res, err);
  }
}

async function getTransaksiById(req, res) {
  try {
    const trx = await SalesTransaction.findByPk(req.params.id, { include });
    if (!trx) return fail(res, 404, "Transaksi tidak ditemukan.");
    const warung = await StoreProfile.findOne();                   // kop struk
    return ok(res, { ...format(trx, req.user.role), warung });
  } catch (err) {
    return handleError(res, err);
  }
}

async function batalkanTransaksi(req, res) {
  try {
    const alasan = String(req.body.alasan || "").trim();
    if (!alasan) return fail(res, 400, "Alasan pembatalan wajib diisi.");
    await db.sequelize.transaction(opsi, async (t) => {
      const trx = await SalesTransaction.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
      if (!trx) throw galat(404, "Transaksi tidak ditemukan.");
      if (trx.status === "DIBATALKAN") throw galat(400, "Transaksi sudah dibatalkan.");
      const items = await TransactionItem.findAll({
        where: { transaction_id: trx.id }, order: [["menu_id", "ASC"]], transaction: t
      });
      for (const i of items) {
        const m = await kunciMenu(i.menu_id, t);
        await mutasi(m, "BATAL", i.jumlah, req.user.id, t, trx.nomor);
      }
      await trx.update({ status: "DIBATALKAN", alasan_batal: alasan }, { transaction: t });
      await audit(req.user.id, `BATAL ${trx.nomor}`, "SELESAI", "DIBATALKAN", t);
    });
    return ok(res, null, "Transaksi dibatalkan, stok dikembalikan.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { createTransaksi, getAllTransaksi, getTransaksiById, batalkanTransaksi };
