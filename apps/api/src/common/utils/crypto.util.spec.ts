import { decryptSecret, encryptSecret, maskValue, safeEqual } from './crypto.util';

const KEY = 'a'.repeat(64); // 32 bytes as hex

describe('crypto.util', () => {
  it('round-trips a secret through AES-256-GCM', () => {
    const payload = encryptSecret('sk-live-super-secret', KEY);
    expect(payload.ciphertext).toBeTruthy();
    expect(payload.iv).toBeTruthy();
    expect(payload.authTag).toBeTruthy();
    expect(decryptSecret(payload, KEY)).toBe('sk-live-super-secret');
  });

  it('produces a unique iv per encryption', () => {
    const a = encryptSecret('same', KEY);
    const b = encryptSecret('same', KEY);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it('fails to decrypt if the auth tag is tampered', () => {
    const payload = encryptSecret('value', KEY);
    const tampered = { ...payload, authTag: Buffer.from('0'.repeat(16)).toString('base64') };
    expect(() => decryptSecret(tampered, KEY)).toThrow();
  });

  it('rejects a wrong-length key', () => {
    expect(() => encryptSecret('x', 'abcd')).toThrow(/32 bytes/);
  });

  it('masks values and compares in constant time', () => {
    expect(maskValue('sk-abcdefghijkl')).toMatch(/••••••/);
    expect(safeEqual('token', 'token')).toBe(true);
    expect(safeEqual('token', 'other')).toBe(false);
  });
});
