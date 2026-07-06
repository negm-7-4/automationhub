import type { Request } from 'express';
import type { MembershipRole } from '@automationhub/shared';

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export interface OrgContext {
  organizationId: string;
  membershipId: string;
  role: MembershipRole;
}

export interface ApiKeyContext {
  id: string;
  organizationId: string;
}

/** Express request augmented by the auth/org guards. */
export interface RequestWithContext extends Request {
  user?: AuthenticatedUser;
  org?: OrgContext;
  apiKey?: ApiKeyContext;
  requestId?: string;
}
