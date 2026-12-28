// Jalankan sekali: npm run seed
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./models");

(async () => {
  try {
    await db.siapkan();
    for (const nama of ["Makanan", "Minuman", "Camilan"]) {
      await db.Category.findOrCreate({ where: { nama } });
    }
    if ((await db.User.count()) === 0) {
      await db.StoreProfile.create({ nama_warung: "WarungMakanKu" });
      await db.User.create({ nama: "Pemilik", pin_hash: await bcrypt.hash("123456", 10), role: "PEMILIK" });
      console.log("Akun dibuat: Pemilik / PIN 123456 (segera ganti)");
    }
    console.log("Seeding selesai");
    process.exit(0);
  } catch (err) {
    console.error("Seeding gagal:", err.message);
    process.exit(1);
  }
})();
