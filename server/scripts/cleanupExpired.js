// [ClaimSense] Deps: mongoose | Purpose: Deletes expired cases, documents, reports, and encrypted files past RETENTION_DAYS.
const { connectDB, disconnectDB } = require('../src/config/db');
const Case = require('../src/models/Case');
const Document = require('../src/models/Document');
const Analysis = require('../src/models/Analysis');
const Report = require('../src/models/Report');
const { getStorage } = require('../src/services/storage/storageAdapter');
const logger = require('../src/utils/logger');

async function cleanupExpired() {
  await connectDB();
  const now = new Date();
  const storage = getStorage();

  const [expiredDocs, expiredReports, expiredCases] = await Promise.all([
    Document.find({ expiresAt: { $lte: now } }).lean(),
    Report.find({ expiresAt: { $lte: now } }).lean(),
    Case.find({ expiresAt: { $lte: now } }).select('_id').lean()
  ]);

  await Promise.all([
    ...expiredDocs.map((d) => storage.remove(d.storageKey).catch(() => {})),
    ...expiredReports.map((r) => storage.remove(r.storageKey).catch(() => {}))
  ]);

  const expiredCaseIds = expiredCases.map((c) => c._id);
  await Promise.all([
    Document.deleteMany({ expiresAt: { $lte: now } }),
    Report.deleteMany({ expiresAt: { $lte: now } }),
    Analysis.deleteMany({ caseId: { $in: expiredCaseIds } }),
    Case.deleteMany({ _id: { $in: expiredCaseIds } })
  ]);

  logger.info('Retention cleanup completed', {
    deletedDocs: expiredDocs.length,
    deletedReports: expiredReports.length,
    deletedCases: expiredCaseIds.length
  });

  await disconnectDB();
}

cleanupExpired().catch((err) => {
  logger.error('Cleanup failed', { message: err.message });
  process.exit(1);
});
