import { Injectable, Logger } from '@nestjs/common';
import { WorkflowStatus } from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { metricsRegistry, workflowsGauge } from './metrics.registry';

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Refresh DB-derived gauges, then render the full registry. */
  async render(): Promise<string> {
    try {
      const groups = await this.prisma.workflow.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { _all: true },
      });
      workflowsGauge.reset();
      for (const status of Object.values(WorkflowStatus)) {
        const row = groups.find((g) => g.status === status);
        workflowsGauge.set({ status }, row?._count._all ?? 0);
      }
    } catch (err) {
      // Metrics should degrade, not fail the scrape (e.g. DB briefly down).
      this.logger.warn(`Skipping DB gauges: ${(err as Error).message}`);
    }
    return metricsRegistry.metrics();
  }
}
