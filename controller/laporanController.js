const { Op } = require("sequelize");
const db = require("../models");
const { ok, fail, handleError } = require("../utils/response");
const { hariIni, rentang } = require("../utils/validasi");

// CSV UTF-8. Awalan ' mencegah rumus di spreadsheet
function kirimCsv(res, nama, rows) {
  const sel = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@]/.test(s)) s = "'" + s;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const kolom = Object.keys(rows[0] || {});
  const isi = [kolom, ...rows.map((r) => kolom.map((k) => r[k]))]
    .map((r) => r.map(sel).join(",")).join("\r\n");
  res.attachment(`${nama}.csv`).type("text/csv; charset=utf-8");
  return res.send("\uFEFF" + isi);
}

async function laporanTransaksi(req, res) {
  try {
    const r = rentang(req.query.dari, req.query.sampai);
    if (r.akhir - r.awal > 366 * 86400000) return fail(res, 400, "Rentang maksimal 366 hari.");
    const semua = await db.SalesTransaction.findAll({
      where: { created_at: { [Op.between]: [r.awal, r.akhir] } },
      include: [{ model: db.TransactionItem, as: "items", include: [{
        model: db.MenuItem, as: "menu", include: [{ model: db.Category, as: "kategori" }]
      }] }]
    });
    const sah = semua.filter((x) => x.status === "SELESAI");
    const perMenu = new Map();
    const perMetode = {};
    const perPesanan = {};
    let penjualan = 0, terjual = 0, laba = 0, tanpaHargaModal = 0;
    for (const trx of sah) {
      penjualan += trx.total;
      laba -= trx.diskon;
      perMetode[trx.metode] = (perMetode[trx.metode] || 0) + trx.total;
      perPesanan[trx.jenis_pesanan] = (perPesanan[trx.jenis_pesanan] || 0) + trx.total;
      for (const i of trx.items) {
        terjual += i.jumlah;
        if (i.harga_modal == null) tanpaHargaModal++;
        else laba += (i.harga_jual - i.harga_modal) * i.jumlah;
        const x = perMenu.get(i.menu_id) ||
          { nama: i.menu.nama, kategori: i.menu.kategori.nama, porsi: 0, nilai: 0 };
        x.porsi += i.jumlah;
        x.nilai += i.subtotal;
        perMenu.set(i.menu_id, x);
      }
    }
    const rincian = [...perMenu.values()].sort((a, b) => b.porsi - a.porsi);   // terlaris di atas
    if (req.query.format === "csv") return kirimCsv(res, `transaksi_${r.dari}_${r.sampai}`, rincian);
    return ok(res, {
      periode: { dari: r.dari, sampai: r.sampai },
      jumlah_transaksi: sah.length,
      jumlah_dibatalkan: semua.length - sah.length,
      total_penjualan: penjualan,                                  // sudah dipotong diskon
      total_porsi: terjual,
      rata_rata_transaksi: sah.length ? Math.round(penjualan / sah.length) : 0,
      per_menu: rincian,                                           // nilai sebelum diskon
      per_metode: perMetode,
      per_jenis_pesanan: perPesanan,
      estimasi_laba_kotor: laba,
      item_tanpa_harga_modal: tanpaHargaModal
    }, sah.length ? "OK" : "Belum ada transaksi pada periode ini");
  } catch (err) {
    return handleError(res, err);
  }
}

async function laporanStok(req, res) {
  try {
    const r = rentang(req.query.tanggal);
    if (r.dari > hariIni()) return fail(res, 400, "Tanggal tidak boleh melebihi hari ini.");
    const items = await db.MenuItem.findAll({
      where: { created_at: { [Op.lte]: r.akhir } },
      include: [{ model: db.Category, as: "kategori" }],
      order: [["nama", "ASC"]]
    });
    const rows = [];
    for (const m of items) {
      const lalu = await db.StockMovement.findOne({
        where: { menu_id: m.id, created_at: { [Op.lt]: r.awal } }, order: [["id", "DESC"]]
      });
      const gerak = await db.StockMovement.findAll({
        where: { menu_id: m.id, created_at: { [Op.between]: [r.awal, r.akhir] } }
      });
      const jml = (...jenis) =>
        gerak.filter((g) => jenis.includes(g.jenis)).reduce((s, g) => s + g.jumlah, 0);
      const awal = lalu ? lalu.stok_sesudah : 0;
      const masuk = jml("MASUK"), terjual = 0 - jml("JUAL", "BATAL"), sesuai = jml("SESUAI");
      const akhir = awal + masuk - terjual + sesuai;
      rows.push({
        nama: m.nama, kategori: m.kategori.nama,
        stok_awal: awal, masuk, terjual, penyesuaian: sesuai, stok_akhir: akhir,
        menipis: akhir <= m.stok_minimum,
        nilai_persediaan: m.harga_modal == null ? null : akhir * m.harga_modal
      });
    }
    rows.sort((a, b) => Number(b.menipis) - Number(a.menipis));
    if (req.query.format === "csv") return kirimCsv(res, `stok_${r.dari}`, rows);
    return ok(res, {
      tanggal: r.dari,
      total_porsi: rows.reduce((s, x) => s + x.stok_akhir, 0),
      nilai_persediaan: rows.reduce((s, x) => s + (x.nilai_persediaan || 0), 0),  // memakai harga modal terakhir
      menu: rows
    });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { laporanTransaksi, laporanStok };
