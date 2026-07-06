import { createHash, randomBytes } from 'node:crypto';

/** URL-safe random token of `bytes` entropy. */
export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** SHA-256 hex digest — used to index/compare opaque tokens (refresh tokens). */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Prefixed API key: `ah_<prefix>_<secret>`; prefix is stored for display. */
export function generateApiKey(): { token: string; prefix: string } {
  const prefix = randomBytes(4).toString('hex');
  const secret = randomBytes(24).toString('base64url');
  return { token: `ah_${prefix}_${secret}`, prefix };
}
