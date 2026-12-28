const { Op } = require("sequelize");
const db = require("../models");
const { ok, fail, handleError } = require("../utils/response");
const { bulatPositif, porsi, rentang } = require("../utils/validasi");
const { kunciMenu, mutasi, audit } = require("../utils/stok");

const ALASAN = ["basi", "rusak", "hilang", "koreksi"];

// Tambah porsi setelah memasak atau belanja
async function stokMasuk(req, res) {
  try {
    const { menu_id, jumlah, harga_modal, catatan } = req.body;
    if (!porsi(jumlah) || jumlah === 0) return fail(res, 400, "Jumlah harus lebih dari 0 porsi.");
    if (harga_modal != null && !bulatPositif(harga_modal)) return fail(res, 400, "Harga modal tidak valid.");
    await db.sequelize.transaction(async (t) => {
      const m = await kunciMenu(menu_id, t);
      await mutasi(m, "MASUK", jumlah, req.user.id, t, catatan);
      if (harga_modal != null && harga_modal !== m.harga_modal) {
        await audit(req.user.id, `UBAH_HARGA_MODAL #${m.id}`, m.harga_modal, harga_modal, t);
        await m.update({ harga_modal }, { transaction: t });
      }
    });
    return ok(res, null, "Stok masuk dicatat.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function penyesuaian(req, res) {
  try {
    const { menu_id, stok_fisik, alasan } = req.body;
    if (!porsi(stok_fisik)) return fail(res, 400, "Stok fisik tidak valid.");
    if (!ALASAN.includes(alasan)) return fail(res, 400, `Alasan wajib: ${ALASAN.join(", ")}.`);
    const selisih = await db.sequelize.transaction(async (t) => {
      const m = await kunciMenu(menu_id, t);
      const lama = m.stok;
      const s = stok_fisik - lama;
      if (s !== 0) {
        await mutasi(m, "SESUAI", s, req.user.id, t, alasan);
        await audit(req.user.id, `PENYESUAIAN_STOK #${m.id}`, lama, stok_fisik, t);
      }
      return s;
    });
    return ok(res, { selisih }, "Penyesuaian selesai.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function riwayatMutasi(req, res) {
  try {
    const { dari, sampai, menu_id, jenis } = req.query;
    const where = {};
    if (dari || sampai) {
      const r = rentang(dari || sampai, sampai);
      where.created_at = { [Op.between]: [r.awal, r.akhir] };
    }
    if (menu_id) where.menu_id = menu_id;
    if (jenis) where.jenis = jenis;
    const rows = await db.StockMovement.findAll({
      where,
      include: [
        { model: db.MenuItem, as: "menu", attributes: ["id", "nama"] },
        { model: db.User, as: "user", attributes: ["id", "nama"] }
      ],
      order: [["id", "DESC"]]
    });
    return ok(res, rows);
  } catch (err) {
    return handleError(res, err);
  }
}

async function stokMenipis(req, res) {
  try {
    const rows = await db.MenuItem.findAll({
      where: { is_active: true, stok: { [Op.lte]: db.sequelize.col("stok_minimum") } },
      attributes: ["id", "nama", "stok", "stok_minimum"],
      order: [["stok", "ASC"]]
    });
    return ok(res, rows);
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { stokMasuk, penyesuaian, riwayatMutasi, stokMenipis };
