// [ClaimSense] Deps: express, multer | Purpose: Mounts /api/cases/:id/documents upload, delete, and signed download routes.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireCaseOwnership } = require('../middleware/ownership');
const { uploadMiddleware } = require('../middleware/upload');
const ctrl = require('../controllers/document.controller');

const router = express.Router({ mergeParams: true });

router.use(requireAuth, requireCaseOwnership);

router.post('/', uploadMiddleware.array('files', 10), ctrl.uploadDocuments);
router.delete('/:docId', ctrl.deleteDocument);
router.get('/:docId/signed-url', ctrl.getDocumentDownloadUrl);
router.get('/:docId/download', ctrl.downloadDocument);

module.exports = router;
