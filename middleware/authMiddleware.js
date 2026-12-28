const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { fail, handleError } = require("../utils/response");

const authMiddleware = async (req, res, next) => {
  const token = (req.headers.authorization || "").split(" ")[1];
  if (!token) return fail(res, 401, "Authorization token tidak ditemukan.");
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return fail(res, 401, "Token tidak valid atau telah kedaluwarsa.");
  }
  try {
    // Cek ulang ke database: akun nonaktif langsung ditolak
    const user = await User.findByPk(decoded.id);
    if (!user || !user.is_active) return fail(res, 401, "Akun tidak aktif.");
    req.user = { id: user.id, role: user.role, nama: user.nama };
    next();
  } catch (err) {
    return handleError(res, err);
  }
};

module.exports = authMiddleware;
