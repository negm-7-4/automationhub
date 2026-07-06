import { SetMetadata } from '@nestjs/common';
import type { MembershipRole } from '@automationhub/shared';

export const ROLES_KEY = 'roles';

/** Restrict a route to members with at least one of the given roles. */
export const Roles = (...roles: MembershipRole[]) => SetMetadata(ROLES_KEY, roles);
