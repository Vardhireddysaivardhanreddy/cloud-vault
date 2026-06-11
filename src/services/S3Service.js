/**
 * S3Service.js — Simulated AWS S3 Object Storage
 * 
 * In a production environment, this would use the AWS SDK:
 *   import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
 * 
 * This implementation uses IndexedDB as a local object store,
 * mirroring the S3 API surface (putObject, getObject, deleteObject, etc.)
 * 
 * Architecture: Service Layer Pattern
 * The controller (React components) never touches storage directly.
 * All operations go through this service, making it a one-line change
 * to swap to real AWS S3 SDK calls.
 */

const DB_NAME = 'cloudvault-s3';
const DB_VERSION = 1;
const STORE_NAME = 'objects';

class S3Service {
  constructor() {
    this.db = null;
    this.bucketName = 'cloudvault-user-files';
  }

  /**
   * Initialize the IndexedDB database (simulates S3 bucket creation)
   * In AWS: aws s3 mb s3://cloudvault-user-files
   */
  async initialize() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
    });
  }

  /**
   * Upload a file to S3 (putObject)
   * 
   * In AWS SDK:
   *   const command = new PutObjectCommand({
   *     Bucket: this.bucketName,
   *     Key: s3Key,
   *     Body: fileBuffer,
   *     ContentType: file.type
   *   });
   *   await s3Client.send(command);
   * 
   * @param {string} s3Key - The object key (like a file path in S3)
   * @param {File} file - The file blob to store
   * @param {function} onProgress - Progress callback (0-100)
   * @returns {Object} Upload result with ETag and key
   */
  async putObject(s3Key, file, onProgress) {
    await this._ensureDb();

    // Simulate upload progress (in real AWS, this uses multipart upload)
    const totalChunks = 10;
    for (let i = 1; i <= totalChunks; i++) {
      await new Promise(r => setTimeout(r, 80 + Math.random() * 120));
      if (onProgress) onProgress(Math.round((i / totalChunks) * 100));
    }

    const arrayBuffer = await file.arrayBuffer();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      const object = {
        key: s3Key,
        body: arrayBuffer,
        contentType: file.type,
        contentLength: file.size,
        lastModified: new Date().toISOString(),
        eTag: this._generateETag()
      };

      const request = store.put(object);
      request.onsuccess = () => resolve({
        ETag: object.eTag,
        Key: s3Key,
        Bucket: this.bucketName
      });
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Download a file from S3 (getObject)
   * 
   * In AWS SDK:
   *   const command = new GetObjectCommand({
   *     Bucket: this.bucketName,
   *     Key: s3Key
   *   });
   *   const response = await s3Client.send(command);
   * 
   * @param {string} s3Key - The object key to retrieve
   * @returns {Object} The stored object with body as Blob
   */
  async getObject(s3Key) {
    await this._ensureDb();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(s3Key);

      request.onsuccess = () => {
        const result = request.result;
        if (!result) {
          reject(new Error(`NoSuchKey: The specified key does not exist. Key: ${s3Key}`));
          return;
        }
        resolve({
          Body: new Blob([result.body], { type: result.contentType }),
          ContentType: result.contentType,
          ContentLength: result.contentLength,
          LastModified: result.lastModified,
          ETag: result.eTag,
          Key: s3Key
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Delete a file from S3 (deleteObject)
   * 
   * In AWS SDK:
   *   const command = new DeleteObjectCommand({
   *     Bucket: this.bucketName,
   *     Key: s3Key
   *   });
   *   await s3Client.send(command);
   */
  async deleteObject(s3Key) {
    await this._ensureDb();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(s3Key);

      request.onsuccess = () => resolve({ DeleteMarker: true, Key: s3Key });
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * List all objects in the bucket (listObjectsV2)
   * 
   * In AWS SDK:
   *   const command = new ListObjectsV2Command({
   *     Bucket: this.bucketName,
   *     Prefix: prefix
   *   });
   *   const response = await s3Client.send(command);
   */
  async listObjects(prefix = '') {
    await this._ensureDb();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const allObjects = request.result || [];
        const filtered = prefix
          ? allObjects.filter(obj => obj.key.startsWith(prefix))
          : allObjects;

        resolve({
          Contents: filtered.map(obj => ({
            Key: obj.key,
            Size: obj.contentLength,
            LastModified: obj.lastModified,
            ETag: obj.eTag
          })),
          KeyCount: filtered.length,
          Prefix: prefix
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Generate a pre-signed URL for temporary file access
   * 
   * In AWS SDK:
   *   import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
   *   const url = await getSignedUrl(s3Client, new GetObjectCommand({
   *     Bucket: this.bucketName,
   *     Key: s3Key
   *   }), { expiresIn: expirySeconds });
   * 
   * @param {string} s3Key - The object key
   * @param {number} expirySeconds - URL validity duration in seconds
   * @returns {Object} Pre-signed URL info with expiry timestamp
   */
  async generatePresignedUrl(s3Key, expirySeconds = 3600) {
    const object = await this.getObject(s3Key);
    const url = URL.createObjectURL(object.Body);
    const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();

    // Store the URL with expiry for tracking
    const presignedUrls = JSON.parse(localStorage.getItem('cv_presigned_urls') || '[]');
    presignedUrls.push({
      url,
      s3Key,
      expiresAt,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('cv_presigned_urls', JSON.stringify(presignedUrls));

    // Auto-revoke after expiry (simulates URL expiration)
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, expirySeconds * 1000);

    return {
      url,
      expiresAt,
      s3Key,
      bucket: this.bucketName
    };
  }

  /**
   * Get total storage used (for quota tracking)
   */
  async getStorageUsed() {
    const objects = await this.listObjects();
    return objects.Contents.reduce((total, obj) => total + obj.Size, 0);
  }

  // --- Private helpers ---

  async _ensureDb() {
    if (!this.db) await this.initialize();
  }

  _generateETag() {
    return '"' + Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(b => b.toString(16).padStart(2, '0')).join('') + '"';
  }
}

// Singleton instance (like a configured S3Client)
const s3Service = new S3Service();
export default s3Service;
