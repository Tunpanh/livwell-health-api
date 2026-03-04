import { encryptMetadata, decryptMetadata } from '../../src/utils/encryption.js';

describe('encryption utils', () => {
  describe('encryptMetadata / decryptMetadata', () => {
    it('returns null for empty object', () => {
      expect(encryptMetadata({})).toBeNull();
      expect(decryptMetadata(null)).toBeNull();
    });

    it('returns null for null/undefined input to encrypt', () => {
      expect(encryptMetadata(null)).toBeNull();
      expect(encryptMetadata(undefined)).toBeNull();
    });

    it('round-trips a simple object', () => {
      const obj = { notes: 'feeling good', quality: 8 };
      const encrypted = encryptMetadata(obj);
      expect(encrypted).toBeTruthy();
      expect(typeof encrypted).toBe('string');
      const decrypted = decryptMetadata(encrypted);
      expect(decrypted).toEqual(obj);
    });

    it('produces different ciphertext each time (IV is random)', () => {
      const obj = { x: 1 };
      const a = encryptMetadata(obj);
      const b = encryptMetadata(obj);
      expect(a).not.toBe(b);
      expect(decryptMetadata(a)).toEqual(obj);
      expect(decryptMetadata(b)).toEqual(obj);
    });

    it('handles unicode in metadata', () => {
      const obj = { note: 'Tiếng Việt – 日本語' };
      const decrypted = decryptMetadata(encryptMetadata(obj));
      expect(decrypted).toEqual(obj);
    });
  });
});
