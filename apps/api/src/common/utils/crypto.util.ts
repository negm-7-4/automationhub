import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

// ---------------------------------------------------------------------------
// AES-256-GCM authenticated encryption for secrets & connection credentials.
// Key is a 32-byte value provided as 64 hex chars (SECRET_ENCRYPTION_KEY).
// Pure functions — unit-tested without DI; wrapped by CryptoService for app use.
// ---------------------------------------------------------------------------

export interface EncryptedPayload {
  ciphertext: string; // base64
  iv: string; // base64
  authTag: string; // base64
}

const ALGO = 'aes-256-gcm';

function keyBuffer(keyHex: string): Buffer {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('Encryption key must be 32 bytes (64 hex chars)');
  }
  return key;
}

export function encryptSecret(plaintext: string, keyHex: string): EncryptedPayload {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, keyBuffer(keyHex), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
  };
}

export function decryptSecret(payload: EncryptedPayload, keyHex: string): string {
  const decipher = createDecipheriv(ALGO, keyBuffer(keyHex), Buffer.from(payload.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return plaintext.toString('utf8');
}

/** Constant-time string comparison (for tokens compared as plaintext). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/** Masked preview of a secret value, e.g. "sk-a••••••cd". */
export function maskValue(value: string): string {
  if (value.length <= 6) return '••••••';
  return `${value.slice(0, 3)}••••••${value.slice(-2)}`;
}
