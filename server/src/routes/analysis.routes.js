// [ClaimSense] Deps: express | Purpose: Mounts /analyze, /resolve-inputs, /status, and /analysis routes.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireCaseOwnership } = require('../middleware/ownership');
const { analysisLimiter } = require('../middleware/rateLimit');
const ctrl = require('../controllers/analysis.controller');

const router = express.Router({ mergeParams: true });

router.use(requireAuth, requireCaseOwnership);

router.post('/analyze', analysisLimiter, ctrl.startAnalysis);
router.post('/resolve-inputs', analysisLimiter, ctrl.resolveMissingInputs);
router.get('/status', ctrl.getStatus);
router.get('/analysis', ctrl.getAnalysis);

module.exports = router;
