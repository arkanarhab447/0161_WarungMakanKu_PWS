const express = require("express");
const router = express.Router();
const { Category } = require("../models");

const auth = require("../controller/authController");
const profile = require("../controller/profileController");
const user = require("../controller/userController");
const master = require("../controller/masterController");
const menu = require("../controller/menuController");
const stok = require("../controller/stokController");
const transaksi = require("../controller/transaksiController");
const laporan = require("../controller/laporanController");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const pemilik = [authMiddleware, roleMiddleware("PEMILIK")];
const semua = [authMiddleware, roleMiddleware("PEMILIK", "KASIR")];

// Auth
router.post("/auth/setup", auth.setup);
router.post("/auth/login", auth.login);
router.post("/auth/refresh", auth.refresh);
router.post("/auth/logout", auth.logout);

// Profil warung, PIN, akun kasir
router.get("/warung", semua, profile.getWarung);
router.put("/warung", pemilik, profile.updateWarung);
router.put("/profile/pin", semua, profile.ubahPin);
router.get("/users", pemilik, user.getAllKasir);
router.post("/users", pemilik, user.createKasir);
router.put("/users/:id", pemilik, user.updateKasir);

// Kategori menu
router.get("/categories", semua, master.list(Category));
router.post("/categories", pemilik, master.tambah(Category));

// Manajemen menu
router.get("/menus", semua, menu.getAllMenu);
router.get("/menus/:id", semua, menu.getMenuById);
router.post("/menus", pemilik, menu.createMenu);
router.put("/menus/:id", pemilik, menu.updateMenu);
router.delete("/menus/:id", pemilik, menu.deleteMenu);
router.get("/menus/:id/photo", semua, menu.getFoto);
router.post("/menus/:id/photo", pemilik, upload.single("foto"), menu.uploadFoto);

// Stok
router.post("/stock/in", pemilik, stok.stokMasuk);
router.post("/stock/adjustment", pemilik, stok.penyesuaian);
router.get("/stock/movements", pemilik, stok.riwayatMutasi);
router.get("/stock/low", semua, stok.stokMenipis);

// Transaksi (POS)
router.post("/transactions", semua, transaksi.createTransaksi);
router.get("/transactions", semua, transaksi.getAllTransaksi);
router.get("/transactions/:id", semua, transaksi.getTransaksiById);
router.patch("/transactions/:id/cancel", pemilik, transaksi.batalkanTransaksi);

// Laporan
router.get("/reports/transactions", pemilik, laporan.laporanTransaksi);
router.get("/reports/stock", pemilik, laporan.laporanStok);

module.exports = router;
