import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { Prisma } from '@prisma/client';
import {
  type AuthResultDto,
  AuditAction,
  MembershipRole,
  type LoginInput,
  type MfaChallengeDto,
  type MfaVerifyInput,
  type OrganizationDto,
  PlanTier,
  type RegisterInput,
  SubscriptionStatus,
  type UserDto,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { uniqueSlug } from '../common/utils/slug.util';
import { toOrganizationDto, toUserDto } from '../common/mappers/user.mapper';
import { MfaService } from './mfa.service';
import { TokenService, type RefreshMeta } from './token.service';

export interface OAuthProfile {
  provider: 'GOOGLE' | 'GITHUB';
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
    private readonly mfa: MfaService,
  ) {}

  async register(input: RegisterInput, meta: RefreshMeta) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const passwordHash = await argon2.hash(input.password);
    const { user, organization, role } = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, name: input.name, passwordHash },
      });
      const { organization, role } = await this.bootstrapWorkspace(
        tx,
        user.id,
        input.organizationName ?? `${input.name}'s Workspace`,
      );
      return { user, organization, role };
    });

    await this.audit.record({
      action: AuditAction.USER_REGISTERED,
      targetType: 'User',
      targetId: user.id,
      targetName: user.email,
      organizationId: organization.id,
      actorId: user.id,
    });

    return this.buildAuthResult(user, organization, role, meta);
  }

  async login(input: LoginInput, meta: RefreshMeta) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (!user || !user.passwordHash || user.deletedAt) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await argon2.verify(user.passwordHash, input.password);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    if (user.totpEnabled) {
      const challenge: MfaChallengeDto = {
        mfaRequired: true,
        mfaToken: this.mfa.issueChallengeToken(user.id),
      };
      return challenge;
    }

    return this.completeLogin(user.id, meta);
  }

  /** Second login step: exchange a valid MFA challenge + TOTP code for a session. */
  async verifyMfa(input: MfaVerifyInput, meta: RefreshMeta) {
    const userId = await this.mfa.verifyChallenge(input.mfaToken, input.code);
    return this.completeLogin(userId, meta);
  }

  private async completeLogin(userId: string, meta: RefreshMeta) {
    const membership = await this.primaryMembership(userId);
    const user = membership.user;
    await this.audit.record({
      action: AuditAction.USER_LOGGED_IN,
      targetType: 'User',
      targetId: user.id,
      organizationId: membership.organizationId,
      actorId: user.id,
    });
    return this.buildAuthResult(user, membership.organization, membership.role, meta);
  }

  async validateOAuthUser(profile: OAuthProfile) {
    const linked = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: { user: true },
    });
    if (linked) return linked.user;

    const existing = await this.prisma.user.findUnique({ where: { email: profile.email } });
    if (existing) {
      await this.prisma.oAuthAccount.create({
        data: {
          userId: existing.id,
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      });
      return existing;
    }

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl ?? null,
          emailVerified: true,
          oauthAccounts: {
            create: { provider: profile.provider, providerAccountId: profile.providerAccountId },
          },
        },
      });
      await this.bootstrapWorkspace(tx, user.id, `${profile.name}'s Workspace`);
      return user;
    });
  }

  /** Issue a token pair for an already-authenticated (e.g. OAuth) user. */
  async issueSessionFor(userId: string, meta: RefreshMeta) {
    const membership = await this.primaryMembership(userId);
    const user = membership.user;
    return this.buildAuthResult(user, membership.organization, membership.role, meta);
  }

  async me(userId: string): Promise<{ user: UserDto; organizations: OrganizationDto[] }> {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, organization: { deletedAt: null } },
      include: { organization: { include: { subscription: true } }, user: true },
      orderBy: { createdAt: 'asc' },
    });
    if (memberships.length === 0) throw new UnauthorizedException('Account has no workspace');

    return {
      user: toUserDto(memberships[0].user),
      organizations: memberships.map((m) =>
        toOrganizationDto(
          m.organization,
          m.role,
          m.organization.subscription?.plan ?? PlanTier.FREE,
        ),
      ),
    };
  }

  // -- helpers --------------------------------------------------------------

  private async bootstrapWorkspace(tx: Prisma.TransactionClient, userId: string, orgName: string) {
    const organization = await tx.organization.create({
      data: { name: orgName, slug: uniqueSlug(orgName) },
    });
    await tx.membership.create({
      data: { userId, organizationId: organization.id, role: MembershipRole.OWNER },
    });
    await tx.subscription.create({
      data: {
        organizationId: organization.id,
        plan: PlanTier.FREE,
        status: SubscriptionStatus.ACTIVE,
      },
    });
    return { organization, role: MembershipRole.OWNER };
  }

  private async primaryMembership(userId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, organization: { deletedAt: null } },
      include: { organization: { include: { subscription: true } }, user: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) throw new UnauthorizedException('Account has no workspace');
    return membership;
  }

  private async buildAuthResult(
    user: {
      id: string;
      email: string;
      name: string;
      avatarUrl: string | null;
      totpEnabled: boolean;
      createdAt: Date;
    },
    organization: {
      id: string;
      name: string;
      slug: string;
      createdAt: Date;
      subscription?: { plan: PlanTier } | null;
    },
    role: MembershipRole,
    meta: RefreshMeta,
  ): Promise<AuthResultDto & { refreshToken: string }> {
    const pair = await this.tokens.issuePair({ id: user.id, email: user.email }, meta);
    return {
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
      expiresIn: pair.expiresIn,
      user: toUserDto(user),
      organization: toOrganizationDto(
        organization,
        role,
        organization.subscription?.plan ?? PlanTier.FREE,
      ),
    };
  }
}
