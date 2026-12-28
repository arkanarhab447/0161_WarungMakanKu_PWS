const bcrypt = require("bcrypt");
const { User, StoreProfile, RefreshToken } = require("../models");
const { ok, fail, handleError } = require("../utils/response");
const { PIN_RE } = require("../utils/validasi");

async function getWarung(req, res) {
  try {
    return ok(res, await StoreProfile.findOne());
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateWarung(req, res) {
  try {
    const { nama_warung, alamat = null, telepon = null } = req.body;
    if (!nama_warung) return fail(res, 400, "Nama warung wajib diisi.");
    const warung = await StoreProfile.findOne();
    if (!warung) return fail(res, 404, "Warung belum disiapkan.");
    await warung.update({ nama_warung, alamat, telepon });
    return ok(res, null, "Profil warung diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function ubahPin(req, res) {
  try {
    const { pin_lama, pin_baru } = req.body;
    if (!PIN_RE.test(pin_baru || "")) return fail(res, 400, "PIN baru harus 6 digit angka.");
    const user = await User.findByPk(req.user.id);
    if (!(await bcrypt.compare(String(pin_lama || ""), user.pin_hash))) {
      return fail(res, 400, "PIN lama salah.");
    }
    await user.update({ pin_hash: await bcrypt.hash(pin_baru, 10) });
    await RefreshToken.update({ revoked: true }, { where: { user_id: user.id } });
    return ok(res, null, "PIN diperbarui, silakan login ulang.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getWarung, updateWarung, ubahPin };
