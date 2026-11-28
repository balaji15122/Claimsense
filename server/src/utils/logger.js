// [ClaimSense] Deps: none (pure JS) | Purpose: Structured JSON logger that automatically redacts Aadhaar, SSN, phone, and secret fields.
const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'authorization',
  'cookie',
  'extractedJson',
  'rawText',
  'buffer',
  'patientName',
  'policyNumber',
  'claimNumber',
  'aadhaar',
  'ssn',
  'phone'
]);

function redactString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]')
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    .replace(/\b(?:\+?1[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, '[REDACTED_PHONE]');
}

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== 'object') return redactString(meta);
  if (Array.isArray(meta)) return meta.map(sanitizeMeta);
  const out = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.has(k)) {
      out[k] = '[REDACTED]';
    } else if (typeof v === 'object' && v !== null) {
      out[k] = sanitizeMeta(v);
    } else {
      out[k] = redactString(v);
    }
  }
  return out;
}

function log(level, message, meta) {
  if (process.env.NODE_ENV === 'test' && level === 'info') return;
  const entry = {
    ts: new Date().toISOString(),
    level,
    msg: redactString(message),
    ...(meta ? { meta: sanitizeMeta(meta) } : {})
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

module.exports = {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta)
};
