import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type MembershipRole, ROLE_RANK } from '@automationhub/shared';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { RequestWithContext } from '../types/request-context';

/** Enforces @Roles() using role precedence (OWNER > ADMIN > MEMBER). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<MembershipRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const org = request.org;
    if (!org) throw new ForbiddenException('No active organization');

    const minRequired = Math.min(...required.map((r) => ROLE_RANK[r]));
    if (ROLE_RANK[org.role] < minRequired) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
