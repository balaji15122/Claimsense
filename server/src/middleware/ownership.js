// [ClaimSense] Deps: mongoose | Purpose: Anti-IDOR guard ensuring users can only access cases they own.
const mongoose = require('mongoose');
const Case = require('../models/Case');

/**
 * Enforces strict per-user ownership on every :id case route (anti-IDOR).
 */
async function requireCaseOwnership(req, res, next) {
  try {
    const caseId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(caseId)) {
      return res.status(404).json({ error: 'Case not found' });
    }
    const caseDoc = await Case.findOne({ _id: caseId, userId: req.user._id });
    if (!caseDoc) {
      return res.status(404).json({ error: 'Case not found' });
    }
    req.caseDoc = caseDoc;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireCaseOwnership };
