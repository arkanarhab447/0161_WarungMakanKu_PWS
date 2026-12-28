// Pengelolaan akun Kasir oleh Pemilik
const bcrypt = require("bcrypt");
const { User, RefreshToken } = require("../models");
const { ok, fail, handleError } = require("../utils/response");
const { PIN_RE } = require("../utils/validasi");

async function getAllKasir(req, res) {
  try {
    const users = await User.findAll({ attributes: ["id", "nama", "role", "is_active"], order: [["nama", "ASC"]] });
    return ok(res, users);
  } catch (err) {
    return handleError(res, err);
  }
}

async function createKasir(req, res) {
  try {
    const { nama, pin } = req.body;
    if (!nama || !PIN_RE.test(pin || "")) return fail(res, 400, "Nama dan PIN 6 digit wajib diisi.");
    const user = await User.create({ nama, pin_hash: await bcrypt.hash(pin, 10), role: "KASIR" });
    return ok(res, { id: user.id }, "Kasir ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

// Aktif/nonaktif dan atur ulang PIN
async function updateKasir(req, res) {
  try {
    const user = await User.findOne({ where: { id: req.params.id, role: "KASIR" } });
    if (!user) return fail(res, 404, "Kasir tidak ditemukan.");
    const { is_active, pin } = req.body;
    if (pin !== undefined) {
      if (!PIN_RE.test(pin)) return fail(res, 400, "PIN harus 6 digit angka.");
      user.pin_hash = await bcrypt.hash(pin, 10);
      user.gagal_login = 0;
      user.terkunci_sampai = null;
    }
    if (typeof is_active === "boolean") user.is_active = is_active;
    await user.save();
    await RefreshToken.update({ revoked: true }, { where: { user_id: user.id } });
    return ok(res, null, "Akun kasir diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllKasir, createKasir, updateKasir };
