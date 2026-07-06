import { Injectable } from '@nestjs/common';
import {
  type ActivityDto,
  type DashboardStatsDto,
  ExecutionStatus,
  type ExecutionTrendPointDto,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { notDeleted } from '../common/utils/query.util';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async stats(organizationId: string): Promise<DashboardStatsDto> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      workflowCount,
      activeWorkflowCount,
      executionCount,
      successCount,
      failureCount,
      duration,
      executionsToday,
    ] = await Promise.all([
      this.prisma.workflow.count({ where: { organizationId, ...notDeleted } }),
      this.prisma.workflow.count({ where: { organizationId, active: true, ...notDeleted } }),
      this.prisma.execution.count({ where: { organizationId } }),
      this.prisma.execution.count({ where: { organizationId, status: ExecutionStatus.SUCCESS } }),
      this.prisma.execution.count({ where: { organizationId, status: ExecutionStatus.FAILED } }),
      this.prisma.execution.aggregate({
        where: { organizationId, durationMs: { not: null } },
        _avg: { durationMs: true },
      }),
      this.prisma.execution.count({
        where: { organizationId, startedAt: { gte: startOfToday } },
      }),
    ]);

    const finished = successCount + failureCount;
    return {
      workflowCount,
      activeWorkflowCount,
      executionCount,
      successCount,
      failureCount,
      successRate: finished ? Math.round((successCount / finished) * 100) : 0,
      failureRate: finished ? Math.round((failureCount / finished) * 100) : 0,
      avgDurationMs: Math.round(duration._avg.durationMs ?? 0),
      executionsToday,
    };
  }

  async trend(organizationId: string, days = 14): Promise<ExecutionTrendPointDto[]> {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const executions = await this.prisma.execution.findMany({
      where: { organizationId, startedAt: { gte: since } },
      select: { startedAt: true, status: true },
    });

    const buckets = new Map<string, { success: number; failed: number }>();
    for (let i = 0; i < days; i += 1) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      buckets.set(d.toISOString().slice(0, 10), { success: 0, failed: 0 });
    }
    for (const exec of executions) {
      const key = exec.startedAt.toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      if (exec.status === ExecutionStatus.SUCCESS) bucket.success += 1;
      else if (exec.status === ExecutionStatus.FAILED) bucket.failed += 1;
    }
    return [...buckets.entries()].map(([date, v]) => ({
      date,
      success: v.success,
      failed: v.failed,
    }));
  }

  async activity(organizationId: string, limit = 12): Promise<ActivityDto[]> {
    const logs = await this.prisma.auditLog.findMany({
      where: { organizationId },
      include: { actor: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return logs.map((log) => ({
      id: log.id,
      action: log.action,
      actorName: log.actor?.name ?? 'System',
      targetType: log.targetType,
      targetName: log.targetName ?? null,
      createdAt: log.createdAt.toISOString(),
    }));
  }
}
