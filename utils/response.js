// Format respons seragam: { success, message, data }
function ok(res, data = null, message = "OK", code = 200) {
  return res.status(code).json({ success: true, message, data });
}

function fail(res, code, message) {
  return res.status(code).json({ success: false, message });
}

// Lempar galat ber-status, ditangkap handleError (membatalkan transaksi database)
function galat(status, message) {
  return Object.assign(new Error(message), { status });
}

function handleError(res, err) {
  if (err.name === "SequelizeUniqueConstraintError") return fail(res, 409, "Data sudah ada (duplikat)");
  if (err.name === "SequelizeForeignKeyConstraintError") return fail(res, 409, "Data tidak valid atau masih dipakai");
  if (err.name === "SequelizeValidationError") return fail(res, 400, "Data tidak valid");
  // PostgreSQL menolak tipe atau panjang data yang salah, misalnya id berupa huruf
  if (["22P02", "22001", "22003"].includes(err.original?.code)) return fail(res, 400, "Format data tidak valid");
  if (err.status) return fail(res, err.status, err.message);
  console.error(err);
  return fail(res, 500, "Terjadi kesalahan server");
}

module.exports = { ok, fail, galat, handleError };
