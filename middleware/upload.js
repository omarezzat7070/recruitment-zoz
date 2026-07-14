const multer = require('multer');

// Keep the file in memory briefly, the controller streams it straight into
// MongoDB GridFS - nothing is ever written to Railway's disk.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max CV size
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('CV must be a PDF or Word document (.pdf, .doc, .docx)'));
    }
    cb(null, true);
  }
});

module.exports = upload;
