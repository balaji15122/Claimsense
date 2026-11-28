// [ClaimSense] Deps: none | Purpose: Regex-redacts Aadhaar, SSN, phone numbers, and emails before sending text to AI.
/**
 * Redacts Aadhaar numbers, SSNs, phone numbers, and email addresses from text
 * before sending it to external AI APIs where personal identifiers are not needed.
 */
function redactPII(text) {
  if (typeof text !== 'string') return text;
  return text
    // Aadhaar (12 digits with optional spaces/dashes)
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_AADHAAR]')
    // US SSN (XXX-XX-XXXX)
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]')
    // Indian mobile numbers (+91 / 10-digit starting 6-9)
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    // US/International phone numbers
    .replace(/(?:\+?1[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, '[REDACTED_PHONE]')
    // Email addresses
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[REDACTED_EMAIL]');
}

module.exports = { redactPII };
