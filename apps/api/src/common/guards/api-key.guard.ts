import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequestWithContext } from '../types/request-context';

/**
 * Authenticates programmatic requests via `x-api-key: ah_<prefix>_<secret>`.
 * Looks up candidate keys by prefix, verifies the argon2 hash, checks expiry
 * and revocation, then attaches the owning organization to the request.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const raw = request.header('x-api-key');
    if (!raw) throw new UnauthorizedException('Missing API key');

    const parts = raw.split('_');
    if (parts.length !== 3 || parts[0] !== 'ah') {
      throw new UnauthorizedException('Malformed API key');
    }
    const prefix = parts[1];

    const candidates = await this.prisma.apiKey.findMany({
      where: { prefix, revokedAt: null },
    });

    for (const key of candidates) {
      if (key.expiresAt && key.expiresAt.getTime() < Date.now()) continue;
      if (await argon2.verify(key.hash, raw)) {
        request.apiKey = { id: key.id, organizationId: key.organizationId };
        await this.prisma.apiKey.update({
          where: { id: key.id },
          data: { lastUsedAt: new Date() },
        });
        return true;
      }
    }
    throw new UnauthorizedException('Invalid API key');
  }
}
