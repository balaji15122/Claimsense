// [ClaimSense] Deps: tesseract.js, pdf-parse | Purpose: Extracts text from PDFs or runs Tesseract OCR on scanned images as a fallback.
const Tesseract = require('tesseract.js');
const pdfParse = require('pdf-parse');
const logger = require('../../utils/logger');

/**
 * Extracts text from a PDF using pdf-parse, or from an image using Tesseract.js OCR.
 */
async function extractTextWithFallback(buffer, mimeType) {
  if (mimeType === 'application/pdf') {
    try {
      const parsed = await pdfParse(buffer);
      const text = (parsed.text || '').trim();
      return { text, ocrUsed: false };
    } catch (err) {
      logger.warn('pdf-parse failed, returning empty text', { message: err.message });
      return { text: '', ocrUsed: false };
    }
  }

  if (mimeType.startsWith('image/')) {
    try {
      const result = await Tesseract.recognize(buffer, 'eng');
      const text = (result?.data?.text || '').trim();
      return { text, ocrUsed: true };
    } catch (err) {
      logger.warn('Tesseract OCR failed', { message: err.message });
      return { text: '', ocrUsed: true };
    }
  }

  return { text: '', ocrUsed: false };
}

module.exports = { extractTextWithFallback };
