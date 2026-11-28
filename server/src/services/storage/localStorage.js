// [ClaimSense] Deps: Node fs/promises | Purpose: Local filesystem storage adapter saving encrypted blobs under /uploads.
const fs = require('fs/promises');
const path = require('path');

class LocalStorageAdapter {
  constructor(baseDir) {
    this.baseDir = path.resolve(baseDir);
  }

  _resolveSafe(key) {
    const cleanKey = key.replace(/^\/+/, '');
    const target = path.resolve(this.baseDir, cleanKey);
    if (!target.startsWith(this.baseDir)) {
      throw new Error('Invalid storage key');
    }
    return target;
  }

  async put(key, buffer) {
    const filePath = this._resolveSafe(key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, buffer);
    return key;
  }

  async get(key) {
    const filePath = this._resolveSafe(key);
    return fs.readFile(filePath);
  }

  async remove(key) {
    const filePath = this._resolveSafe(key);
    await fs.rm(filePath, { force: true });
  }
}

module.exports = LocalStorageAdapter;
