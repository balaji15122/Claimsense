// [ClaimSense] Deps: tesseract.js, pdf-parse | Purpose: Decrypts documents, redacts PII, runs OCR/vision extraction, and returns structured JSON.
const env = require('../../config/env');
const { callAiStructured } = require('../ai/aiClient');
const {
  billExtractionSchema,
  policyExtractionSchema,
  settlementExtractionSchema
} = require('../ai/schemas');
const {
  getMockBillExtraction,
  getMockPolicyExtraction,
  getMockSettlementExtraction
} = require('../ai/mockResponses');
const {
  BILL_EXTRACTION_SYSTEM_PROMPT,
  BILL_EXTRACTION_USER_PROMPT
} = require('../../prompts/extractBill.prompt');
const {
  POLICY_EXTRACTION_SYSTEM_PROMPT,
  POLICY_EXTRACTION_USER_PROMPT
} = require('../../prompts/extractPolicy.prompt');
const {
  SETTLEMENT_EXTRACTION_SYSTEM_PROMPT,
  SETTLEMENT_EXTRACTION_USER_PROMPT
} = require('../../prompts/extractSettlement.prompt');
const { extractTextWithFallback } = require('./ocrService');
const { redactPII } = require('../security/piiRedactor');
const { decryptBuffer } = require('../security/encryption');
const { getStorage } = require('../storage/storageAdapter');

const CONFIG_BY_TYPE = {
  bill: {
    systemPrompt: BILL_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: BILL_EXTRACTION_USER_PROMPT,
    schema: billExtractionSchema,
    mockFn: getMockBillExtraction
  },
  policy: {
    systemPrompt: POLICY_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: POLICY_EXTRACTION_USER_PROMPT,
    schema: policyExtractionSchema,
    mockFn: getMockPolicyExtraction
  },
  settlement: {
    systemPrompt: SETTLEMENT_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: SETTLEMENT_EXTRACTION_USER_PROMPT,
    schema: settlementExtractionSchema,
    mockFn: getMockSettlementExtraction
  }
};

async function extractDocument(doc) {
  const cfg = CONFIG_BY_TYPE[doc.type];
  if (!cfg) {
    throw new Error(`Unknown document type: ${doc.type}`);
  }

  if (env.MOCK_AI) {
    return {
      data: cfg.mockFn(),
      ocrUsed: false,
      modelUsed: 'mock-ai',
      tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 }
    };
  }

  const storage = getStorage();
  const encrypted = await storage.get(doc.storageKey);
  const plainBuffer = decryptBuffer(encrypted, doc.encryptionIv, doc.encryptionTag);

  const { text: extractedText, ocrUsed } = await extractTextWithFallback(
    plainBuffer,
    doc.mimeType
  );
  const safeText = redactPII(extractedText);

  const contentBlocks = [];
  if (doc.mimeType === 'application/pdf') {
    contentBlocks.push({
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: plainBuffer.toString('base64')
      }
    });
  } else if (doc.mimeType.startsWith('image/')) {
    contentBlocks.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: doc.mimeType,
        data: plainBuffer.toString('base64')
      }
    });
  }

  if (safeText && safeText.length > 20) {
    contentBlocks.push({
      type: 'text',
      text: `OCR / Extracted Text (PII redacted):\n${safeText.slice(0, 30000)}`
    });
  }

  contentBlocks.push({ type: 'text', text: cfg.userPrompt });

  const result = await callAiStructured({
    systemPrompt: cfg.systemPrompt,
    userContent: contentBlocks,
    schema: cfg.schema
  });

  return {
    data: result.data,
    ocrUsed,
    modelUsed: result.modelUsed,
    tokenUsage: result.tokenUsage
  };
}

module.exports = { extractDocument };
