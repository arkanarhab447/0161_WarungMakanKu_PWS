// Daftar master kategori menu
const { ok, fail, handleError } = require("../utils/response");

const list = (Model) => async (req, res) => {
  try {
    return ok(res, await Model.findAll({ order: [["nama", "ASC"]] }));
  } catch (err) {
    return handleError(res, err);
  }
};

const tambah = (Model) => async (req, res) => {
  try {
    const nama = String(req.body.nama || "").trim();
    if (!nama) return fail(res, 400, "Nama wajib diisi.");
    const row = await Model.create({ nama });
    return ok(res, { id: row.id }, "Data ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
};

module.exports = { list, tambah };
