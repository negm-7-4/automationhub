import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditAction,
  type CreateOrganizationInput,
  type InviteMemberInput,
  MembershipRole,
  type MembershipDto,
  NotificationLevel,
  NotificationType,
  type OrganizationDto,
  PlanTier,
  type UpdateMemberRoleInput,
  PLAN_LIMITS,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { OrgContext } from '../common/types/request-context';
import { toOrganizationDto, toUserDto } from '../common/mappers/user.mapper';
import { uniqueSlug } from '../common/utils/slug.util';
import { generateToken } from '../common/utils/token.util';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Create an additional organization owned by the current user. */
  async create(userId: string, input: CreateOrganizationInput): Promise<OrganizationDto> {
    const org = await this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: { name: input.name, slug: input.slug ? input.slug : uniqueSlug(input.name) },
      });
      await tx.membership.create({
        data: { userId, organizationId: organization.id, role: MembershipRole.OWNER },
      });
      await tx.subscription.create({ data: { organizationId: organization.id } });
      return organization;
    });

    await this.audit.record({
      action: AuditAction.ORG_CREATED,
      targetType: 'Organization',
      targetId: org.id,
      targetName: org.name,
      organizationId: org.id,
      actorId: userId,
    });
    return toOrganizationDto(org, MembershipRole.OWNER, PlanTier.FREE);
  }

  async current(org: OrgContext): Promise<OrganizationDto> {
    const organization = await this.prisma.organization.findFirst({
      where: { id: org.organizationId, deletedAt: null },
      include: { subscription: true },
    });
    if (!organization) throw new NotFoundException('Organization not found');
    return toOrganizationDto(
      organization,
      org.role,
      organization.subscription?.plan ?? PlanTier.FREE,
    );
  }

  async members(organizationId: string): Promise<MembershipDto[]> {
    const memberships = await this.prisma.membership.findMany({
      where: { organizationId },
      include: { user: true },
      orderBy: { createdAt: 'asc' },
    });
    return memberships.map((m) => ({
      id: m.id,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
      user: toUserDto(m.user),
    }));
  }

  async invite(org: OrgContext, actorId: string, input: InviteMemberInput) {
    const [memberCount, subscription] = await Promise.all([
      this.prisma.membership.count({ where: { organizationId: org.organizationId } }),
      this.prisma.subscription.findUnique({ where: { organizationId: org.organizationId } }),
    ]);
    const limit = PLAN_LIMITS[subscription?.plan ?? PlanTier.FREE].members;
    if (memberCount >= limit) {
      throw new ForbiddenException(
        `Member limit reached for the ${subscription?.plan ?? 'FREE'} plan`,
      );
    }

    const alreadyMember = await this.prisma.membership.findFirst({
      where: { organizationId: org.organizationId, user: { email: input.email } },
    });
    if (alreadyMember) throw new ConflictException('User is already a member');

    const invitation = await this.prisma.invitation.upsert({
      where: { organizationId_email: { organizationId: org.organizationId, email: input.email } },
      create: {
        organizationId: org.organizationId,
        email: input.email,
        role: input.role,
        token: generateToken(24),
        invitedById: actorId,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      },
      update: {
        role: input.role,
        status: 'PENDING',
        token: generateToken(24),
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      },
    });

    await this.audit.record({
      action: AuditAction.MEMBER_INVITED,
      targetType: 'Invitation',
      targetId: invitation.id,
      targetName: input.email,
      organizationId: org.organizationId,
      actorId,
    });
    await this.notifications.create({
      organizationId: org.organizationId,
      type: NotificationType.MEMBER_INVITED,
      title: 'Member invited',
      message: `${input.email} was invited as ${input.role}.`,
      level: NotificationLevel.INFO,
    });
    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      token: invitation.token,
    };
  }

  async updateMemberRole(
    org: OrgContext,
    actorId: string,
    targetUserId: string,
    input: UpdateMemberRoleInput,
  ) {
    if (org.role !== MembershipRole.OWNER) {
      throw new ForbiddenException('Only owners can change roles');
    }
    const membership = await this.prisma.membership.findFirst({
      where: { organizationId: org.organizationId, userId: targetUserId },
    });
    if (!membership) throw new NotFoundException('Member not found');

    // Prevent demoting the last owner.
    if (membership.role === MembershipRole.OWNER && input.role !== MembershipRole.OWNER) {
      const owners = await this.prisma.membership.count({
        where: { organizationId: org.organizationId, role: MembershipRole.OWNER },
      });
      if (owners <= 1) throw new ForbiddenException('An organization must keep at least one owner');
    }

    const updated = await this.prisma.membership.update({
      where: { id: membership.id },
      data: { role: input.role },
      include: { user: true },
    });
    await this.audit.record({
      action: AuditAction.MEMBER_ROLE_CHANGED,
      targetType: 'Membership',
      targetId: updated.id,
      targetName: updated.user.email,
      organizationId: org.organizationId,
      actorId,
      metadata: { role: input.role },
    });
    return {
      id: updated.id,
      role: updated.role,
      createdAt: updated.createdAt.toISOString(),
      user: toUserDto(updated.user),
    };
  }
}
