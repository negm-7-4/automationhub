import { Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuditAction, type ApiKeyDto, type CreateApiKeyInput } from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { generateApiKey } from '../common/utils/token.util';

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(organizationId: string): Promise<ApiKeyDto[]> {
    const keys = await this.prisma.apiKey.findMany({
      where: { organizationId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return keys.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.prefix,
      lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
      expiresAt: k.expiresAt?.toISOString() ?? null,
      createdAt: k.createdAt.toISOString(),
    }));
  }

  /** Create a key and return the plaintext token exactly once. */
  async create(
    organizationId: string,
    actorId: string,
    input: CreateApiKeyInput,
  ): Promise<ApiKeyDto> {
    const { token, prefix } = generateApiKey();
    const hash = await argon2.hash(token);
    const expiresAt = input.expiresInDays
      ? new Date(Date.now() + input.expiresInDays * 24 * 3600 * 1000)
      : null;

    const key = await this.prisma.apiKey.create({
      data: { organizationId, name: input.name, hash, prefix, expiresAt, createdById: actorId },
    });
    await this.audit.record({
      action: AuditAction.APIKEY_CREATED,
      targetType: 'ApiKey',
      targetId: key.id,
      targetName: key.name,
      organizationId,
      actorId,
    });
    return {
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      lastUsedAt: null,
      expiresAt: key.expiresAt?.toISOString() ?? null,
      createdAt: key.createdAt.toISOString(),
      token,
    };
  }

  async revoke(organizationId: string, actorId: string, id: string): Promise<void> {
    const existing = await this.prisma.apiKey.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('API key not found');
    await this.prisma.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
    await this.audit.record({
      action: AuditAction.APIKEY_REVOKED,
      targetType: 'ApiKey',
      targetId: id,
      targetName: existing.name,
      organizationId,
      actorId,
    });
  }
}
