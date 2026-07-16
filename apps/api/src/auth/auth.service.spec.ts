import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { MfaService } from './mfa.service';
import { TokenService } from './token.service';

jest.mock('argon2');

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock };
    membership: { findFirst: jest.Mock };
  };
  let tokens: { issuePair: jest.Mock };
  let audit: { record: jest.Mock };
  let mfa: { issueChallengeToken: jest.Mock; verifyChallenge: jest.Mock };

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn() },
      membership: { findFirst: jest.fn() },
    };
    tokens = {
      issuePair: jest
        .fn()
        .mockResolvedValue({ accessToken: 'a', refreshToken: 'r', expiresIn: 900 }),
    };
    audit = { record: jest.fn().mockResolvedValue(undefined) };
    mfa = {
      issueChallengeToken: jest.fn().mockReturnValue('challenge-token'),
      verifyChallenge: jest.fn(),
    };
    service = new AuthService(
      prisma as unknown as PrismaService,
      tokens as unknown as TokenService,
      audit as unknown as AuditService,
      mfa as unknown as MfaService,
    );
  });

  describe('register', () => {
    it('rejects a duplicate email', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.com' });
      await expect(
        service.register({ email: 'a@b.com', password: 'Abcdef12', name: 'A' }, {}),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('rejects an unknown account', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({ email: 'x@y.com', password: 'secret' }, {}),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hash',
        deletedAt: null,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(false);
      await expect(
        service.login({ email: 'a@b.com', password: 'wrong' }, {}),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('issues a session on valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        name: 'A',
        avatarUrl: null,
        passwordHash: 'hash',
        totpEnabled: false,
        deletedAt: null,
        createdAt: new Date(),
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      prisma.membership.findFirst.mockResolvedValue({
        id: 'm1',
        role: 'OWNER',
        organizationId: 'o1',
        organization: {
          id: 'o1',
          name: 'Org',
          slug: 'org',
          createdAt: new Date(),
          subscription: { plan: 'FREE' },
        },
        user: {
          id: 'u1',
          email: 'a@b.com',
          name: 'A',
          avatarUrl: null,
          totpEnabled: false,
          createdAt: new Date(),
        },
      });

      const result = await service.login({ email: 'a@b.com', password: 'right' }, {});
      if ('mfaRequired' in result) throw new Error('expected a session, got MFA challenge');
      expect(result.accessToken).toBe('a');
      expect(result.organization.role).toBe('OWNER');
      expect(tokens.issuePair).toHaveBeenCalled();
    });

    it('returns an MFA challenge instead of tokens when TOTP is enabled', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        passwordHash: 'hash',
        totpEnabled: true,
        deletedAt: null,
      });
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const result = await service.login({ email: 'a@b.com', password: 'right' }, {});
      expect(result).toEqual({ mfaRequired: true, mfaToken: 'challenge-token' });
      expect(tokens.issuePair).not.toHaveBeenCalled();
    });
  });

  describe('verifyMfa', () => {
    it('completes the login once the challenge is verified', async () => {
      mfa.verifyChallenge.mockResolvedValue('u1');
      prisma.membership.findFirst.mockResolvedValue({
        id: 'm1',
        role: 'OWNER',
        organizationId: 'o1',
        organization: {
          id: 'o1',
          name: 'Org',
          slug: 'org',
          createdAt: new Date(),
          subscription: { plan: 'FREE' },
        },
        user: {
          id: 'u1',
          email: 'a@b.com',
          name: 'A',
          avatarUrl: null,
          totpEnabled: true,
          createdAt: new Date(),
        },
      });

      const result = await service.verifyMfa({ mfaToken: 't', code: '123456' }, {});
      expect(mfa.verifyChallenge).toHaveBeenCalledWith('t', '123456');
      expect(result.accessToken).toBe('a');
      expect(result.user.totpEnabled).toBe(true);
    });
  });
});
