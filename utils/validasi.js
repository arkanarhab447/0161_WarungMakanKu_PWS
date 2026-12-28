// Aturan angka yang dipakai bersama
const bulatPositif = (v) => Number.isInteger(v) && v > 0 && v <= 100000000;     // Rupiah
const porsi = (v) => Number.isInteger(v) && v >= 0 && v <= 100000;               // jumlah porsi
const PIN_RE = /^\d{6}$/;

// Rentang waktu satu hari menurut zona warung
const TZ = () => process.env.DB_TZ || "+07:00";
const hariIni = () => {
  const [j, m] = TZ().slice(1).split(":").map(Number);
  const geser = (TZ()[0] === "-" ? -1 : 1) * (j * 60 + m) * 60000;
  return new Date(Date.now() + geser).toISOString().slice(0, 10);
};
function rentang(dari, sampai) {
  dari = dari || hariIni();
  sampai = sampai || dari;
  const awal = new Date(`${dari}T00:00:00.000${TZ()}`);
  const akhir = new Date(`${sampai}T23:59:59.999${TZ()}`);
  if (Number.isNaN(awal.getTime()) || Number.isNaN(akhir.getTime()) || awal > akhir) {
    throw Object.assign(new Error("Tanggal tidak valid (format YYYY-MM-DD)."), { status: 400 });
  }
  return { dari, sampai, awal, akhir };
}

module.exports = { bulatPositif, porsi, PIN_RE, hariIni, rentang };
