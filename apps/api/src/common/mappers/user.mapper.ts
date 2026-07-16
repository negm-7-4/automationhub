import type { OrganizationDto, UserDto } from '@automationhub/shared';
import type { MembershipRole, PlanTier } from '@automationhub/shared';
import type { Organization, User } from '@prisma/client';

export function toUserDto(
  user: Pick<User, 'id' | 'email' | 'name' | 'avatarUrl' | 'totpEnabled' | 'createdAt'>,
): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    totpEnabled: user.totpEnabled,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toOrganizationDto(
  org: Pick<Organization, 'id' | 'name' | 'slug' | 'createdAt'>,
  role: MembershipRole,
  plan: PlanTier,
): OrganizationDto {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    role,
    plan,
    createdAt: org.createdAt.toISOString(),
  };
}
