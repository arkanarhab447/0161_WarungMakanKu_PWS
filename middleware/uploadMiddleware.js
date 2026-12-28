// Foto menu: JPG/PNG, maksimal 2 MB
const multer = require("multer");

// Vercel tidak bisa menyimpan file, jadi foto ditahan di memori lalu masuk database
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (["image/jpeg", "image/png"].includes(file.mimetype)) return cb(null, true);
    cb(Object.assign(new Error("File harus JPG atau PNG"), { status: 400 }));
  }
});

module.exports = upload;
