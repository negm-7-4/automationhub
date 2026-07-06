import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuditAction } from '@automationhub/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantContextService } from '../../prisma/tenant-context.service';

export interface AuditInput {
  action: AuditAction | string;
  targetType: string;
  targetId?: string;
  targetName?: string;
  organizationId?: string;
  actorId?: string;
  metadata?: Prisma.InputJsonValue;
  ip?: string;
}

/** Best-effort audit trail. Never throws into the request path. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: TenantContextService,
  ) {}

  async record(input: AuditInput): Promise<void> {
    const organizationId = input.organizationId ?? this.tenant.organizationId;
    if (!organizationId) return;
    try {
      await this.prisma.auditLog.create({
        data: {
          organizationId,
          actorId: input.actorId ?? this.tenant.userId ?? null,
          action: input.action,
          targetType: input.targetType,
          targetId: input.targetId ?? null,
          targetName: input.targetName ?? null,
          metadata: input.metadata ?? Prisma.JsonNull,
          ip: input.ip ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to write audit log: ${(err as Error).message}`);
    }
  }
}
