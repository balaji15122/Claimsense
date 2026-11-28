// [ClaimSense] Deps: uuid, sharp, pdf-lib | Purpose: Sanitizes, encrypts, stores, deletes, and serves signed downloads for documents.
const { v4: uuidv4 } = require('uuid');
const Document = require('../models/Document');
const env = require('../config/env');
const { sanitizeUploadedFile } = require('../services/security/fileSanitizer');
const { encryptBuffer, decryptBuffer } = require('../services/security/encryption');
const { getStorage } = require('../services/storage/storageAdapter');
const { signDownloadToken, verifyDownloadToken } = require('../services/security/signedUrl');

const VALID_TYPES = new Set(['bill', 'policy', 'settlement']);

async function uploadDocuments(req, res, next) {
  try {
    const docType = req.body.type;
    if (!VALID_TYPES.has(docType)) {
      return res.status(400).json({ error: 'Invalid document type. Must be bill, policy, or settlement' });
    }

    if (!req.caseDoc.consentGivenAt) {
      if (req.body.consentGiven === 'true' || req.body.consentGiven === true) {
        req.caseDoc.consentGivenAt = new Date();
        await req.caseDoc.save();
      } else {
        return res.status(400).json({ error: 'Explicit privacy consent is required before uploading documents' });
      }
    }

    const files = req.files?.length ? req.files : req.file ? [req.file] : [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    // Policy and settlement are single-document slots: replace existing if re-uploaded
    if (docType === 'policy' || docType === 'settlement') {
      const existing = await Document.find({ caseId: req.caseDoc._id, userId: req.user._id, type: docType });
      const storage = getStorage();
      await Promise.all(existing.map((d) => storage.remove(d.storageKey).catch(() => {})));
      await Document.deleteMany({ caseId: req.caseDoc._id, userId: req.user._id, type: docType });
    }

    const storage = getStorage();
    const expiresAt = new Date(Date.now() + env.RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const createdDocs = [];

    for (const file of files) {
      const { buffer: cleanBuffer, mimeType } = await sanitizeUploadedFile(file.buffer);
      const { encrypted, iv, tag } = encryptBuffer(cleanBuffer);
      const storageKey = `${req.user._id}/${req.caseDoc._id}/${uuidv4()}`;
      await storage.put(storageKey, encrypted);

      const doc = await Document.create({
        caseId: req.caseDoc._id,
        userId: req.user._id,
        type: docType,
        originalName: file.originalname.slice(0, 180),
        mimeType,
        sizeBytes: cleanBuffer.length,
        storageKey,
        encryptionIv: iv,
        encryptionTag: tag,
        status: 'uploaded',
        expiresAt
      });
      createdDocs.push(doc);
    }

    res.status(201).json({ documents: createdDocs });
  } catch (err) {
    next(err);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findOne({
      _id: req.params.docId,
      caseId: req.caseDoc._id,
      userId: req.user._id
    });
    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const storage = getStorage();
    await storage.remove(doc.storageKey).catch(() => {});
    await Document.deleteOne({ _id: doc._id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

async function getDocumentDownloadUrl(req, res, next) {
  try {
    const doc = await Document.findOne({
      _id: req.params.docId,
      caseId: req.caseDoc._id,
      userId: req.user._id
    });
    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const { token, expires } = signDownloadToken({
      resourceId: doc._id.toString(),
      userId: req.user._id.toString(),
      ttlSeconds: 300
    });
    res.json({
      url: `/api/cases/${req.caseDoc._id}/documents/${doc._id}/download?token=${token}&expires=${expires}`
    });
  } catch (err) {
    next(err);
  }
}

async function downloadDocument(req, res, next) {
  try {
    const { token, expires } = req.query;
    const doc = await Document.findOne({
      _id: req.params.docId,
      caseId: req.caseDoc._id,
      userId: req.user._id
    });
    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }
    const valid = verifyDownloadToken({
      resourceId: doc._id.toString(),
      userId: req.user._id.toString(),
      expires,
      token
    });
    if (!valid) {
      return res.status(403).json({ error: 'Invalid or expired download link' });
    }
    const storage = getStorage();
    const encrypted = await storage.get(doc.storageKey);
    const plain = decryptBuffer(encrypted, doc.encryptionIv, doc.encryptionTag);

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(plain);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadDocuments,
  deleteDocument,
  getDocumentDownloadUrl,
  downloadDocument
};
