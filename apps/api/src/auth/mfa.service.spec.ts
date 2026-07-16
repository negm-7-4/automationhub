import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as OTPAuth from 'otpauth';
import { MfaService } from './mfa.service';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto.service';
import { AppConfig } from '../config/app.config';

/** Compute the current TOTP code the way an authenticator app would. */
function currentCode(base32: string, email: string): string {
  return new OTPAuth.TOTP({
    issuer: 'AutomationHub',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(base32),
  }).generate();
}

describe('MfaService', () => {
  let service: MfaService;
  let dbUser: Record<string, unknown>;
  let prisma: {
    user: { findUniqueOrThrow: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  };

  beforeEach(() => {
    dbUser = {
      id: 'u1',
      email: 'a@b.com',
      totpEnabled: false,
      totpSecret: null,
    };
    prisma = {
      user: {
        findUniqueOrThrow: jest.fn().mockImplementation(() => Promise.resolve(dbUser)),
        findUnique: jest.fn().mockImplementation(() => Promise.resolve(dbUser)),
        update: jest.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
          Object.assign(dbUser, data);
          return Promise.resolve(dbUser);
        }),
      },
    };
    // Pass-through "encryption" — the real CryptoService is covered by crypto.util.spec.
    const crypto = {
      encrypt: (v: string) => ({ ciphertext: v, iv: 'iv', authTag: 'tag' }),
      decrypt: (p: { ciphertext: string }) => p.ciphertext,
    };
    const config = { get: () => 'test-jwt-secret' };
    service = new MfaService(
      prisma as unknown as PrismaService,
      crypto as unknown as CryptoService,
      new JwtService({}),
      config as unknown as AppConfig,
    );
  });

  it('setup returns a base32 secret and otpauth URL and stores it encrypted', async () => {
    const result = await service.setup('u1');
    expect(result.secret).toMatch(/^[A-Z2-7]+$/);
    expect(result.otpauthUrl).toContain('otpauth://totp/');
    expect(result.otpauthUrl).toContain('AutomationHub');
    expect(dbUser.totpSecret).toEqual(expect.objectContaining({ ciphertext: result.secret }));
    expect(dbUser.totpEnabled).toBe(false);
  });

  it('enable accepts the current authenticator code and switches MFA on', async () => {
    const { secret } = await service.setup('u1');
    await service.enable('u1', currentCode(secret, 'a@b.com'));
    expect(dbUser.totpEnabled).toBe(true);
  });

  it('enable rejects a wrong code', async () => {
    await service.setup('u1');
    await expect(service.enable('u1', '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(dbUser.totpEnabled).toBe(false);
  });

  it('enable requires setup first', async () => {
    await expect(service.enable('u1', '123456')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('verifyChallenge exchanges a valid token + code for the user id', async () => {
    const { secret } = await service.setup('u1');
    await service.enable('u1', currentCode(secret, 'a@b.com'));

    const token = service.issueChallengeToken('u1');
    await expect(service.verifyChallenge(token, currentCode(secret, 'a@b.com'))).resolves.toBe(
      'u1',
    );
  });

  it('verifyChallenge rejects a bogus token', async () => {
    await expect(service.verifyChallenge('not-a-jwt', '123456')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('verifyChallenge rejects a wrong code', async () => {
    const { secret } = await service.setup('u1');
    await service.enable('u1', currentCode(secret, 'a@b.com'));
    const token = service.issueChallengeToken('u1');
    await expect(service.verifyChallenge(token, '000000')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('disable turns MFA off with a valid code and clears the secret', async () => {
    const { secret } = await service.setup('u1');
    await service.enable('u1', currentCode(secret, 'a@b.com'));
    await service.disable('u1', currentCode(secret, 'a@b.com'));
    expect(dbUser.totpEnabled).toBe(false);
    expect(dbUser.totpSecret).toBeNull();
  });
});
