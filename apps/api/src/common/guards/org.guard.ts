import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantContextService } from '../../prisma/tenant-context.service';
import type { RequestWithContext } from '../types/request-context';

/**
 * Resolves the active organization for the authenticated user and attaches it
 * to the request + tenant context. The org is taken from the `x-organization-id`
 * header when present (org switcher), otherwise the user's earliest membership.
 * Runs after JwtAuthGuard.
 */
@Injectable()
export class OrgGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: TenantContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();

    // An API-key authenticated request already carries its organization.
    if (request.apiKey) {
      request.org = {
        organizationId: request.apiKey.organizationId,
        membershipId: 'api-key',
        role: 'ADMIN',
      };
      this.tenant.set('organizationId', request.apiKey.organizationId);
      return true;
    }

    const user = request.user;
    if (!user) throw new UnauthorizedException('Not authenticated');

    const requestedOrgId = request.header('x-organization-id') ?? undefined;
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId: user.id,
        ...(requestedOrgId ? { organizationId: requestedOrgId } : {}),
        organization: { deletedAt: null },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (!membership) {
      throw new ForbiddenException('No access to the requested organization');
    }

    request.org = {
      organizationId: membership.organizationId,
      membershipId: membership.id,
      role: membership.role,
    };
    this.tenant.set('organizationId', membership.organizationId);
    this.tenant.set('userId', user.id);
    return true;
  }
}
