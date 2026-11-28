// [ClaimSense] Deps: express | Purpose: Mounts DELETE /api/me/data for one-click privacy wipe.
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/account.controller');

const router = express.Router();

router.delete('/data', requireAuth, ctrl.deleteAllMyData);

module.exports = router;
