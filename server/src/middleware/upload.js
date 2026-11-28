// [ClaimSense] Deps: multer | Purpose: Parses multipart file uploads into memory with a 10 MB per-file limit.
const multer = require('multer');

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10
  }
});

module.exports = { uploadMiddleware, MAX_FILE_SIZE };
