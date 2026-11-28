// [ClaimSense] Deps: jest | Purpose: Unit tests verifying Aadhaar, SSN, phone, and email redaction.
const { redactPII } = require('../../src/services/security/piiRedactor');

describe('PII Redactor', () => {
  test('redacts Aadhaar, SSN, phone numbers, and emails', () => {
    const input =
      'Patient Aadhaar 1234 5678 9012, SSN 123-45-6789, Phone +91 9876543210, Email test@example.com';
    const output = redactPII(input);
    expect(output).not.toContain('1234 5678 9012');
    expect(output).not.toContain('123-45-6789');
    expect(output).not.toContain('9876543210');
    expect(output).not.toContain('test@example.com');
    expect(output).toContain('[REDACTED_AADHAAR]');
    expect(output).toContain('[REDACTED_SSN]');
    expect(output).toContain('[REDACTED_PHONE]');
    expect(output).toContain('[REDACTED_EMAIL]');
  });
});
