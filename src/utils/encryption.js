import crypto from 'node:crypto';
import config from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit nonce for GCM
const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 100000;
const SALT =
  process.env.HEALTH_DATA_ENCRYPTION_SALT || 'livwell-health-metadata-salt';

const key = crypto.pbkdf2Sync(
  config.HEALTH_DATA_ENCRYPTION_PASSPHRASE,
  SALT,
  PBKDF2_ITERATIONS,
  KEY_LENGTH,
  'sha256',
);

export function encryptMetadata(obj) {
  if (!obj || Object.keys(obj).length === 0) {
    return null;
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const json = JSON.stringify(obj);
  const ciphertext = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, ciphertext]).toString('base64');
  return payload;
}

export function decryptMetadata(payload) {
  if (!payload) return null;

  const buffer = Buffer.from(payload, 'base64');
  const iv = buffer.subarray(0, IV_LENGTH);
  const authTag = buffer.subarray(IV_LENGTH, IV_LENGTH + 16);
  const ciphertext = buffer.subarray(IV_LENGTH + 16);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');

  return JSON.parse(decrypted);
}

