// [ClaimSense] Deps: @aws-sdk/client-s3 (optional) | Purpose: S3-compatible storage adapter for production deployments.
const env = require('../../config/env');

/**
 * S3-compatible storage adapter interface for production deployments.
 * Uses AWS SDK v3 (@aws-sdk/client-s3) when STORAGE_DRIVER=s3.
 */
class S3StorageAdapter {
  constructor() {
    this.bucket = env.S3_BUCKET;
    this.region = env.S3_REGION;
    this.endpoint = env.S3_ENDPOINT;
  }

  _getClient() {
    let S3Client;
    try {
      ({ S3Client } = require('@aws-sdk/client-s3'));
    } catch {
      throw new Error('Install @aws-sdk/client-s3 to use STORAGE_DRIVER=s3');
    }
    return new S3Client({
      region: this.region || 'us-east-1',
      ...(this.endpoint ? { endpoint: this.endpoint, forcePathStyle: true } : {}),
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY
      }
    });
  }

  async put(key, buffer) {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const client = this._getClient();
    await client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ServerSideEncryption: 'AES256'
      })
    );
    return key;
  }

  async get(key) {
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const client = this._getClient();
    const res = await client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    const chunks = [];
    for await (const chunk of res.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async remove(key) {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    const client = this._getClient();
    await client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

module.exports = S3StorageAdapter;
