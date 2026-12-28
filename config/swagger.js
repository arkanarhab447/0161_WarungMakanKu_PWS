// Dokumentasi OpenAPI. Tampilan Swagger UI dimuat dari CDN agar jalan di Vercel
const paths = {};
const CONTOH_MENU = {
  nama: "Nasi Goreng Spesial", category_id: 1, harga_jual: 15000,
  harga_modal: 9000, stok_awal: 30, stok_minimum: 5
};

// tambah(metode, path, grup, ringkasan, { body, query, publik, foto })
function tambah(metode, path, tag, summary, o = {}) {
  const parameters = [
    ...[...path.matchAll(/{(\w+)}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "integer" } })),
    ...(o.query || []).map((name) => ({ name, in: "query", schema: { type: "string" } }))
  ];
  const op = { tags: [tag], summary, parameters, responses: { 200: { description: "Lihat field success, message, data" } } };
  if (o.publik) op.security = [];
  if (o.body) {
    op.requestBody = { content: { "application/json": { schema: { type: "object" }, example: o.body } } };
  }
  if (o.foto) {
    op.requestBody = { content: { "multipart/form-data": { schema: {
      type: "object", properties: { foto: { type: "string", format: "binary" } } } } } };
  }
  (paths[path] ||= {})[metode] = op;
}

const login = { nama: "Pemilik", pin: "123456" };
const token = { refreshToken: "tempel_refresh_token" };

tambah("post", "/auth/setup", "Auth", "Setup warung pertama kali", { publik: true, body: { nama_warung: "Warung Bu Sari", ...login } });
tambah("post", "/auth/login", "Auth", "Login", { publik: true, body: login });
tambah("post", "/auth/refresh", "Auth", "Perbarui access token", { publik: true, body: token });
tambah("post", "/auth/logout", "Auth", "Logout", { publik: true, body: token });

tambah("get", "/warung", "Warung", "Lihat profil warung");
tambah("put", "/warung", "Warung", "Ubah profil warung", { body: { nama_warung: "Warung Bu Sari", alamat: "Jl. Mawar 1", telepon: "08123456789" } });
tambah("put", "/profile/pin", "Warung", "Ubah PIN sendiri", { body: { pin_lama: "123456", pin_baru: "654321" } });
tambah("get", "/users", "Pengguna", "Daftar pengguna");
tambah("post", "/users", "Pengguna", "Tambah kasir", { body: { nama: "Budi", pin: "111111" } });
tambah("put", "/users/{id}", "Pengguna", "Aktif/nonaktif atau reset PIN kasir", { body: { is_active: false } });

tambah("get", "/categories", "Kategori", "Daftar kategori");
tambah("post", "/categories", "Kategori", "Tambah kategori", { body: { nama: "Gorengan" } });

tambah("get", "/menus", "Menu", "Daftar dan cari menu", { query: ["q", "category_id", "sort", "arsip"] });
tambah("post", "/menus", "Menu", "Tambah menu", { body: CONTOH_MENU });
tambah("get", "/menus/{id}", "Menu", "Detail menu");
tambah("put", "/menus/{id}", "Menu", "Ubah menu", { body: { ...CONTOH_MENU, stok_awal: undefined, harga_jual: 16000 } });
tambah("delete", "/menus/{id}", "Menu", "Hapus atau arsipkan");
tambah("get", "/menus/{id}/photo", "Menu", "Lihat foto");
tambah("post", "/menus/{id}/photo", "Menu", "Unggah foto JPG/PNG maks 2 MB", { foto: true });

tambah("post", "/stock/in", "Stok", "Tambah porsi", { body: { menu_id: 1, jumlah: 20, harga_modal: 9000, catatan: "masak siang" } });
tambah("post", "/stock/adjustment", "Stok", "Penyesuaian stok", { body: { menu_id: 1, stok_fisik: 25, alasan: "basi" } });
tambah("get", "/stock/movements", "Stok", "Riwayat mutasi", { query: ["dari", "sampai", "menu_id", "jenis"] });
tambah("get", "/stock/low", "Stok", "Menu hampir habis");

tambah("post", "/transactions", "Transaksi", "Simpan penjualan", { body: { items: [{ menu_id: 1, jumlah: 2, catatan: "pedas" }], jenis_pesanan: "DINE_IN", nomor_meja: "3", metode: "TUNAI", uang_diterima: 50000 } });
tambah("get", "/transactions", "Transaksi", "Riwayat (default hari ini)", { query: ["dari", "sampai", "q"] });
tambah("get", "/transactions/{id}", "Transaksi", "Detail transaksi (struk)");
tambah("patch", "/transactions/{id}/cancel", "Transaksi", "Batalkan transaksi", { body: { alasan: "Salah input" } });

tambah("get", "/reports/transactions", "Laporan", "Laporan penjualan", { query: ["dari", "sampai", "format"] });
tambah("get", "/reports/stock", "Laporan", "Laporan stok", { query: ["tanggal", "format"] });

const spec = {
  openapi: "3.0.3",
  info: { title: "WarungMakanKu API", version: "1.0.0" },
  servers: [{ url: "/api" }],
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } },
  security: [{ bearerAuth: [] }],
  paths
};

const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14";
const halaman = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>WarungMakanKu API</title>
<link rel="stylesheet" href="${CDN}/swagger-ui.css"></head>
<body><div id="swagger"></div>
<script src="${CDN}/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: "/api-docs.json", dom_id: "#swagger", persistAuthorization: true });</script>
</body></html>`;

module.exports = { spec, halaman };
