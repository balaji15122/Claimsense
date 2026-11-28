// [ClaimSense] Deps: mongoose | Purpose: Implements DELETE /api/me/data to wipe all files and database records for a user.
const Case = require('../models/Case');
const Document = require('../models/Document');
const Analysis = require('../models/Analysis');
const Report = require('../models/Report');
const User = require('../models/User');
const { getStorage } = require('../services/storage/storageAdapter');
const env = require('../config/env');

async function deleteAllMyData(req, res, next) {
  try {
    const userId = req.user._id;
    const [docs, reports] = await Promise.all([
      Document.find({ userId }).lean(),
      Report.find({ userId }).lean()
    ]);

    const storage = getStorage();
    await Promise.all([
      ...docs.map((d) => storage.remove(d.storageKey).catch(() => {})),
      ...reports.map((r) => storage.remove(r.storageKey).catch(() => {}))
    ]);

    await Promise.all([
      Document.deleteMany({ userId }),
      Analysis.deleteMany({ userId }),
      Report.deleteMany({ userId }),
      Case.deleteMany({ userId })
    ]);

    if (req.query.deleteAccount === 'true') {
      await User.deleteOne({ _id: userId });
      res.clearCookie('claimsense_token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.NODE_ENV === 'production'
      });
    }

    res.json({ ok: true, deletedDocuments: docs.length, deletedReports: reports.length });
  } catch (err) {
    next(err);
  }
}

module.exports = { deleteAllMyData };
