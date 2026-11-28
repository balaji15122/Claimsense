// [ClaimSense] Deps: express | Purpose: Mounts /report generation, /preview, and signed /download routes.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireCaseOwnership } = require('../middleware/ownership');
const ctrl = require('../controllers/report.controller');

const router = express.Router({ mergeParams: true });

router.use(requireAuth, requireCaseOwnership);

router.post('/', ctrl.generateReport);
router.get('/preview', ctrl.previewReportHtml);
router.get('/download', ctrl.downloadReport);

module.exports = router;
