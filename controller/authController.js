const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Op } = require("sequelize");
const db = require("../models");
const { ok, fail, handleError } = require("../utils/response");
const { PIN_RE } = require("../utils/validasi");
const { User, RefreshToken, StoreProfile } = db;

const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const signAccess = (u) =>
  jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || "15m" });
const profil = (u) => ({ id: u.id, nama: u.nama, role: u.role });

async function setup(req, res) {
  try {
    const { nama_warung, alamat, telepon, nama, pin } = req.body;
    if (!nama_warung || !nama) return fail(res, 400, "Nama warung dan nama pemilik wajib diisi.");
    if (!PIN_RE.test(pin || "")) return fail(res, 400, "PIN harus 6 digit angka.");
    if (await User.count()) return fail(res, 409, "Warung sudah disiapkan.");
    await db.sequelize.transaction(async (t) => {
      await StoreProfile.create({ nama_warung, alamat, telepon }, { transaction: t });
      await User.create(
        { nama, pin_hash: await bcrypt.hash(pin, 10), role: "PEMILIK" }, { transaction: t });
    });
    return ok(res, null, "Warung berhasil disiapkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function login(req, res) {
  try {
    const { nama, pin } = req.body;
    if (!nama || !pin) return fail(res, 400, "Nama dan PIN wajib diisi.");
    const user = await User.findOne({ where: { nama: String(nama) } });
    if (!user) return fail(res, 401, "Nama atau PIN salah.");
    if (user.terkunci_sampai && user.terkunci_sampai > new Date()) {
      const sisa = Math.ceil((user.terkunci_sampai - Date.now()) / 1000);
      return fail(res, 429, `Terkunci, coba lagi dalam ${sisa} detik.`);
    }
    if (!(await bcrypt.compare(String(pin), user.pin_hash))) {
      const gagal = user.gagal_login + 1;
      const kunci = gagal >= 5;
      await user.update({
        gagal_login: kunci ? 0 : gagal,
        terkunci_sampai: kunci ? new Date(Date.now() + 30000) : null
      });
      return fail(res, 401, kunci ? "PIN salah. Terkunci 30 detik." : `PIN salah. Sisa percobaan: ${5 - gagal}`);
    }
    if (!user.is_active) return fail(res, 403, "Akun dinonaktifkan.");
    await user.update({ gagal_login: 0, terkunci_sampai: null });

    const refreshToken = jwt.sign(
      { id: user.id, jti: crypto.randomUUID() },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }
    );
    await RefreshToken.create({
      user_id: user.id,
      token_hash: sha(refreshToken),
      expires_at: new Date(jwt.decode(refreshToken).exp * 1000)
    });
    return ok(res, { accessToken: signAccess(user), refreshToken, user: profil(user) }, "Login berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return fail(res, 400, "Refresh token wajib diisi.");
    try {
      jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      return fail(res, 401, "Refresh token tidak valid.");
    }
    const row = await RefreshToken.findOne({
      where: { token_hash: sha(refreshToken), revoked: false, expires_at: { [Op.gt]: new Date() } },
      include: [{ model: User, as: "user" }]
    });
    if (!row || !row.user.is_active) return fail(res, 401, "Sesi berakhir, silakan login ulang.");
    return ok(res, { accessToken: signAccess(row.user) }, "Token diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function logout(req, res) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.update({ revoked: true }, { where: { token_hash: sha(String(refreshToken)) } });
    }
    return ok(res, null, "Logout berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { setup, login, refresh, logout };
