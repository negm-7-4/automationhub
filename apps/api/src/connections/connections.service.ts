import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  type ConnectionDto,
  type ConnectionStatus,
  type CreateConnectionInput,
  getConnector,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { CryptoService } from '../common/crypto.service';

@Injectable()
export class ConnectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  async list(organizationId: string): Promise<ConnectionDto[]> {
    const connections = await this.prisma.connection.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return connections.map((c) => ({
      id: c.id,
      name: c.name,
      connectorId: c.connectorId,
      status: c.status as ConnectionStatus,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  async create(
    organizationId: string,
    actorId: string,
    input: CreateConnectionInput,
  ): Promise<ConnectionDto> {
    const connector = getConnector(input.connectorId);
    if (!connector) throw new NotFoundException('Unknown connector');

    const enc = this.crypto.encrypt(JSON.stringify(input.credentials));
    const connection = await this.prisma.connection.create({
      data: {
        organizationId,
        name: input.name,
        connectorId: input.connectorId,
        ciphertext: enc.ciphertext,
        iv: enc.iv,
        authTag: enc.authTag,
      },
    });
    await this.audit.record({
      action: AuditAction.CONNECTION_CREATED,
      targetType: 'Connection',
      targetId: connection.id,
      targetName: connection.name,
      organizationId,
      actorId,
    });
    return {
      id: connection.id,
      name: connection.name,
      connectorId: connection.connectorId,
      status: connection.status as ConnectionStatus,
      createdAt: connection.createdAt.toISOString(),
    };
  }

  async remove(organizationId: string, actorId: string, id: string): Promise<void> {
    const existing = await this.prisma.connection.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('Connection not found');
    await this.prisma.connection.delete({ where: { id } });
    await this.audit.record({
      action: AuditAction.CONNECTION_DELETED,
      targetType: 'Connection',
      targetId: id,
      targetName: existing.name,
      organizationId,
      actorId,
    });
  }
}
