import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditAction,
  type CreateSecretInput,
  PlanTier,
  PLAN_LIMITS,
  type SecretDto,
  type UpdateSecretInput,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { CryptoService } from '../common/crypto.service';
import { maskValue } from '../common/utils/crypto.util';

@Injectable()
export class SecretsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  async list(organizationId: string): Promise<SecretDto[]> {
    const secrets = await this.prisma.secret.findMany({
      where: { organizationId },
      orderBy: { key: 'asc' },
    });
    return secrets.map((s) => ({
      id: s.id,
      key: s.key,
      description: s.description ?? null,
      preview: maskValue(
        this.crypto.decrypt({ ciphertext: s.ciphertext, iv: s.iv, authTag: s.authTag }),
      ),
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }));
  }

  async create(
    organizationId: string,
    actorId: string,
    input: CreateSecretInput,
  ): Promise<SecretDto> {
    const [count, subscription, existing] = await Promise.all([
      this.prisma.secret.count({ where: { organizationId } }),
      this.prisma.subscription.findUnique({ where: { organizationId } }),
      this.prisma.secret.findUnique({
        where: { organizationId_key: { organizationId, key: input.key } },
      }),
    ]);
    if (existing) throw new ConflictException('A secret with this key already exists');
    const plan = subscription?.plan ?? PlanTier.FREE;
    if (count >= PLAN_LIMITS[plan].secrets) {
      throw new ForbiddenException(`Secret limit reached for the ${plan} plan`);
    }

    const enc = this.crypto.encrypt(input.value);
    const secret = await this.prisma.secret.create({
      data: {
        organizationId,
        key: input.key,
        description: input.description ?? null,
        ciphertext: enc.ciphertext,
        iv: enc.iv,
        authTag: enc.authTag,
      },
    });
    await this.audit.record({
      action: AuditAction.SECRET_CREATED,
      targetType: 'Secret',
      targetId: secret.id,
      targetName: secret.key,
      organizationId,
      actorId,
    });
    return {
      id: secret.id,
      key: secret.key,
      description: secret.description ?? null,
      preview: maskValue(input.value),
      createdAt: secret.createdAt.toISOString(),
      updatedAt: secret.updatedAt.toISOString(),
    };
  }

  async update(organizationId: string, id: string, input: UpdateSecretInput): Promise<SecretDto> {
    const existing = await this.prisma.secret.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('Secret not found');
    const enc = this.crypto.encrypt(input.value);
    const secret = await this.prisma.secret.update({
      where: { id },
      data: {
        description: input.description ?? existing.description,
        ciphertext: enc.ciphertext,
        iv: enc.iv,
        authTag: enc.authTag,
      },
    });
    return {
      id: secret.id,
      key: secret.key,
      description: secret.description ?? null,
      preview: maskValue(input.value),
      createdAt: secret.createdAt.toISOString(),
      updatedAt: secret.updatedAt.toISOString(),
    };
  }

  async remove(organizationId: string, actorId: string, id: string): Promise<void> {
    const existing = await this.prisma.secret.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('Secret not found');
    await this.prisma.secret.delete({ where: { id } });
    await this.audit.record({
      action: AuditAction.SECRET_DELETED,
      targetType: 'Secret',
      targetId: id,
      targetName: existing.key,
      organizationId,
      actorId,
    });
  }
}
