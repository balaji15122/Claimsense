// [ClaimSense] Deps: Node crypto | Purpose: Generates and verifies short-lived HMAC-SHA256 tokens for secure file downloads.
const crypto = require('crypto');
const env = require('../../config/env');

function signDownloadToken({ resourceId, userId, ttlSeconds = 300 }) {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${resourceId}:${userId}:${expires}`;
  const sig = crypto
    .createHmac('sha256', env.SIGNED_URL_SECRET)
    .update(payload)
    .digest('hex');
  return { token: sig, expires };
}

function verifyDownloadToken({ resourceId, userId, expires, token }) {
  const expNum = Number(expires);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${resourceId}:${userId}:${expNum}`;
  const expected = crypto
    .createHmac('sha256', env.SIGNED_URL_SECRET)
    .update(payload)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(token, 'hex'));
  } catch {
    return false;
  }
}

module.exports = { signDownloadToken, verifyDownloadToken };
