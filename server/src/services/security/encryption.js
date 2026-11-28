// [ClaimSense] Deps: Node crypto | Purpose: Encrypts and decrypts file buffers at rest using AES-256-GCM.
const crypto = require('crypto');
const env = require('../../config/env');

const ALGORITHM = 'aes-256-gcm';

function getKey() {
  return Buffer.from(env.FILE_ENCRYPTION_KEY, 'hex');
}

function encryptBuffer(plainBuffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex')
  };
}

function decryptBuffer(encryptedBuffer, ivHex, tagHex) {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
}

module.exports = { encryptBuffer, decryptBuffer };
