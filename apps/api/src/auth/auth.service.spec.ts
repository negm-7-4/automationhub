import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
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
    service = new AuthService(
      prisma as unknown as PrismaService,
      tokens as unknown as TokenService,
      audit as unknown as AuditService,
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
        user: { id: 'u1', email: 'a@b.com', name: 'A', avatarUrl: null, createdAt: new Date() },
      });

      const result = await service.login({ email: 'a@b.com', password: 'right' }, {});
      expect(result.accessToken).toBe('a');
      expect(result.organization.role).toBe('OWNER');
      expect(tokens.issuePair).toHaveBeenCalled();
    });
  });
});
