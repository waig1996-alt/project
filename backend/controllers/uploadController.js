const multer = require('multer');
const path = require('path');

/* V05: CWE-434 - Небезопасная загрузка файлов (без валидации типа и расширения) */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ message: 'File uploaded', url: fileUrl });
  } catch (err) {
    res.status(500).json({ error: 'Upload failed' });
  }
};

exports.uploadMiddleware = upload.single('file');
