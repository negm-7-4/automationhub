import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  type NotificationDto,
  type NotificationLevel,
  type NotificationListDto,
  type NotificationQuery,
  type NotificationType,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { toSkipTake } from '../common/utils/query.util';

export interface CreateNotificationInput {
  organizationId: string;
  /** Target a single member; omit to broadcast to the whole organization. */
  userId?: string;
  type: NotificationType | string;
  title: string;
  message: string;
  level?: NotificationLevel;
}

function toDto(n: {
  id: string;
  type: string;
  title: string;
  message: string;
  level: string;
  read: boolean;
  createdAt: Date;
}): NotificationDto {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    level: n.level as NotificationDto['level'],
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  };
}

/**
 * Persistent + realtime notifications. `create` never throws into the caller's
 * request path — a failed notification must not fail the business action.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async create(input: CreateNotificationInput): Promise<void> {
    try {
      const notification = await this.prisma.notification.create({
        data: {
          organizationId: input.organizationId,
          userId: input.userId ?? null,
          type: input.type,
          title: input.title,
          message: input.message,
          level: input.level ?? 'info',
        },
      });
      this.realtime.emitNotification(input.organizationId, {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        level: notification.level as NotificationDto['level'],
        createdAt: notification.createdAt.toISOString(),
      });
    } catch (err) {
      this.logger.warn(`Failed to create notification: ${(err as Error).message}`);
    }
  }

  async list(
    organizationId: string,
    userId: string,
    query: NotificationQuery,
  ): Promise<NotificationListDto> {
    const where: Prisma.NotificationWhereInput = {
      organizationId,
      OR: [{ userId: null }, { userId }],
      ...(query.unreadOnly ? { read: false } : {}),
    };
    const [items, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({
        where: { organizationId, OR: [{ userId: null }, { userId }], read: false },
      }),
    ]);
    return {
      items: items.map(toDto),
      unreadCount,
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  }

  async markRead(organizationId: string, userId: string, id: string): Promise<NotificationDto> {
    const existing = await this.prisma.notification.findFirst({
      where: { id, organizationId, OR: [{ userId: null }, { userId }] },
    });
    if (!existing) throw new NotFoundException('Notification not found');
    const updated = await this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
    return toDto(updated);
  }

  async markAllRead(organizationId: string, userId: string): Promise<{ updated: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { organizationId, OR: [{ userId: null }, { userId }], read: false },
      data: { read: true },
    });
    return { updated: result.count };
  }
}
