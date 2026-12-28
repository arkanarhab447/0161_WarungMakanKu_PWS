const { Op } = require("sequelize");
const db = require("../models");
const { ok, fail, galat, handleError } = require("../utils/response");
const { bulatPositif, porsi } = require("../utils/validasi");
const { kunciMenu, mutasi, audit } = require("../utils/stok");
const { MenuItem, Category, TransactionItem, StockMovement } = db;

const include = [{ model: Category, as: "kategori" }];

// Kasir tidak boleh melihat harga modal
function format(m, role) {
  const j = m.toJSON();
  j.status_stok = j.stok === 0 ? "Habis" : j.stok <= j.stok_minimum ? "Hampir Habis" : "Tersedia";
  if (role !== "PEMILIK") delete j.harga_modal;
  return j;
}

function validasi(b) {
  const nama = String(b.nama || "").trim();
  if (!nama || nama.length > 60) throw galat(400, "Nama wajib diisi, maksimal 60 karakter.");
  if (!b.category_id) throw galat(400, "Kategori wajib dipilih.");
  if (!bulatPositif(b.harga_jual)) throw galat(400, "Harga jual harus bilangan bulat lebih dari 0.");
  if (b.harga_modal != null && !bulatPositif(b.harga_modal)) throw galat(400, "Harga modal tidak valid.");
  if (!porsi(b.stok_minimum ?? 0)) throw galat(400, "Stok minimum tidak valid.");
  return {
    nama, category_id: b.category_id, harga_jual: b.harga_jual,
    harga_modal: b.harga_modal ?? null, stok_minimum: b.stok_minimum ?? 0, deskripsi: b.deskripsi ?? null
  };
}

async function getAllMenu(req, res) {
  try {
    const { q, category_id, sort, arsip } = req.query;
    const where = { is_active: !(arsip === "1" && req.user.role === "PEMILIK") };
    if (q) where.nama = { [Op.like]: `%${q}%` };          // CITEXT: tanpa beda huruf besar/kecil
    if (category_id) where.category_id = category_id;
    const kolom = { nama: "nama", harga: "harga_jual", stok: "stok" }[sort] || "nama";
    const rows = await MenuItem.findAll({ where, include, order: [[kolom, "ASC"]] });
    return ok(res, rows.map((m) => format(m, req.user.role)));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getMenuById(req, res) {
  try {
    const m = await MenuItem.findByPk(req.params.id, { include });
    if (!m || (!m.is_active && req.user.role !== "PEMILIK")) return fail(res, 404, "Menu tidak ditemukan.");
    return ok(res, format(m, req.user.role));
  } catch (err) {
    return handleError(res, err);
  }
}

async function createMenu(req, res) {
  try {
    const data = validasi(req.body);
    const stokAwal = req.body.stok_awal ?? 0;
    if (!porsi(stokAwal)) return fail(res, 400, "Stok awal tidak valid.");
    const kode = String(req.body.kode || `MNU-${Date.now()}`).trim();
    const menu = await db.sequelize.transaction(async (t) => {
      const m = await MenuItem.create({ ...data, kode, stok: 0 }, { transaction: t });
      if (stokAwal > 0) await mutasi(m, "MASUK", stokAwal, req.user.id, t, "Stok awal");
      return m;
    });
    return ok(res, { id: menu.id, kode }, "Menu ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

// Stok TIDAK diubah di sini, hanya lewat /stock
async function updateMenu(req, res) {
  try {
    const data = validasi(req.body);
    await db.sequelize.transaction(async (t) => {
      const m = await kunciMenu(req.params.id, t);
      const lama = m.harga_jual;
      if (data.harga_jual !== lama) {
        // Pengaman salah ketik harga
        if (Math.abs(data.harga_jual - lama) > lama / 2 && req.body.konfirmasi_harga !== true) {
          throw galat(409, "Harga berubah lebih dari 50%. Kirim konfirmasi_harga: true.");
        }
        await audit(req.user.id, `UBAH_HARGA_JUAL #${m.id}`, lama, data.harga_jual, t);
      }
      if (data.harga_modal !== m.harga_modal) {
        await audit(req.user.id, `UBAH_HARGA_MODAL #${m.id}`, m.harga_modal, data.harga_modal, t);
      }
      await m.update(data, { transaction: t });
    });
    return ok(res, null, "Menu diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

// Menu yang sudah punya riwayat hanya diarsipkan
async function deleteMenu(req, res) {
  try {
    const m = await MenuItem.findByPk(req.params.id);
    if (!m) return fail(res, 404, "Menu tidak ditemukan.");
    const riwayat = (await TransactionItem.count({ where: { menu_id: m.id } })) +
      (await StockMovement.count({ where: { menu_id: m.id } }));
    if (riwayat > 0) {
      await m.update({ is_active: false });
      return ok(res, null, "Menu diarsipkan karena sudah punya riwayat.");
    }
    await m.destroy();
    return ok(res, null, "Menu dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function uploadFoto(req, res) {
  try {
    if (!req.file) return fail(res, 400, "File foto wajib diunggah.");
    const m = await MenuItem.findByPk(req.params.id);
    if (!m) return fail(res, 404, "Menu tidak ditemukan.");
    await m.update({
      foto: req.file.buffer, foto_tipe: req.file.mimetype, foto_path: `/api/menus/${m.id}/photo`
    });
    return ok(res, { foto_path: m.foto_path }, "Foto disimpan.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function getFoto(req, res) {
  try {
    const m = await MenuItem.unscoped().findByPk(req.params.id);
    if (!m || !m.foto) return fail(res, 404, "Foto tidak ditemukan.");
    return res.type(m.foto_tipe).send(m.foto);
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllMenu, getMenuById, createMenu, updateMenu, deleteMenu, uploadFoto, getFoto };
