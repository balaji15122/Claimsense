// [ClaimSense] Deps: sharp, pdf-lib | Purpose: Validates magic bytes, runs malware check hook, and strips EXIF/PDF metadata.
const sharp = require('sharp');
const { PDFDocument } = require('pdf-lib');

const ALLOWED_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);

/**
 * Inspects magic bytes of a buffer to determine its true MIME type.
 */
function detectMimeByMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return null;

  // PDF: %PDF-
  if (buffer.slice(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
    buffer.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Pluggable virus-scan hook.
 * In production, wire to ClamAV daemon (clamdscan) or cloud AV API.
 */
async function scanForMalware(buffer) {
  // EICAR test signature check as a baseline safeguard
  const eicar = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
  if (buffer.includes(eicar)) {
    const err = new Error('Uploaded file failed malware scan');
    err.status = 400;
    throw err;
  }
  return { clean: true };
}

/**
 * Strips EXIF/metadata from images and PDF metadata from PDFs.
 */
async function stripMetadata(buffer, mimeType) {
  if (mimeType === 'application/pdf') {
    try {
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      pdfDoc.setTitle('');
      pdfDoc.setAuthor('');
      pdfDoc.setSubject('');
      pdfDoc.setKeywords([]);
      pdfDoc.setProducer('ClaimSense');
      pdfDoc.setCreator('ClaimSense');
      const cleaned = await pdfDoc.save();
      return Buffer.from(cleaned);
    } catch {
      // If PDF cannot be re-saved cleanly, return original buffer
      return buffer;
    }
  }

  if (mimeType.startsWith('image/')) {
    const pipeline = sharp(buffer).rotate(); // auto-orient before stripping EXIF
    if (mimeType === 'image/png') return pipeline.png().toBuffer();
    if (mimeType === 'image/webp') return pipeline.webp().toBuffer();
    return pipeline.jpeg({ quality: 92 }).toBuffer();
  }

  return buffer;
}

async function sanitizeUploadedFile(buffer) {
  const detectedMime = detectMimeByMagicBytes(buffer);
  if (!detectedMime || !ALLOWED_MIMES.has(detectedMime)) {
    const err = new Error('Unsupported or invalid file format. Allowed: PDF, PNG, JPEG, WEBP');
    err.status = 400;
    throw err;
  }
  await scanForMalware(buffer);
  const sanitizedBuffer = await stripMetadata(buffer, detectedMime);
  return { buffer: sanitizedBuffer, mimeType: detectedMime };
}

module.exports = {
  detectMimeByMagicBytes,
  scanForMalware,
  stripMetadata,
  sanitizeUploadedFile
};
