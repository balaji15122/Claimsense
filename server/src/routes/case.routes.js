// [ClaimSense] Deps: express | Purpose: Mounts protected, ownership-checked /api/cases CRUD endpoints.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireCaseOwnership } = require('../middleware/ownership');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/case.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', ctrl.listCases);
router.post('/', validate(ctrl.createCaseSchema), ctrl.createCase);
router.get('/:id', requireCaseOwnership, ctrl.getCase);
router.patch('/:id', requireCaseOwnership, validate(ctrl.updateCaseSchema), ctrl.updateCase);
router.delete('/:id', requireCaseOwnership, ctrl.deleteCase);

module.exports = router;
