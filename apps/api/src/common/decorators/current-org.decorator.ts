import { createParamDecorator, type ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { OrgContext, RequestWithContext } from '../types/request-context';

/** Returns the active organization context established by OrgGuard. */
export const CurrentOrg = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): OrgContext => {
    const request = ctx.switchToHttp().getRequest<RequestWithContext>();
    if (!request.org) throw new ForbiddenException('No active organization');
    return request.org;
  },
);
