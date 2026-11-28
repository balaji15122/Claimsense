// [ClaimSense] Deps: none | Purpose: Factory returning LocalStorageAdapter or S3StorageAdapter based on STORAGE_DRIVER.
const env = require('../../config/env');
const LocalStorageAdapter = require('./localStorage');
const S3StorageAdapter = require('./s3Storage');

let instance = null;

function getStorage() {
  if (!instance) {
    if (env.STORAGE_DRIVER === 's3') {
      instance = new S3StorageAdapter();
    } else {
      instance = new LocalStorageAdapter(env.UPLOAD_DIR);
    }
  }
  return instance;
}

module.exports = { getStorage };
