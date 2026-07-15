import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import type { Execution, Prisma } from '@prisma/client';
import {
  AuditAction,
  ExecutionMode,
  ExecutionStatus,
  type ExecutionQuery,
  type ExecutionDto,
  NotificationLevel,
  NotificationType,
  type Paginated,
  type RunWorkflowInput,
  TERMINAL_EXECUTION_STATUSES,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { buildPage, toSkipTake } from '../common/utils/query.util';
import { N8nClient } from '../n8n/n8n.client';
import type { N8nExecution } from '../n8n/n8n.types';
import { NotificationsService } from '../notifications/notifications.service';
import { recordExecutionMetric } from '../observability/execution-metrics';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { toExecutionDto } from './execution.mapper';
import { EXECUTION_MONITOR_QUEUE, type MonitorJobData } from './executions.constants';

@Injectable()
export class ExecutionsService {
  private readonly logger = new Logger(ExecutionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly n8n: N8nClient,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    @InjectQueue(EXECUTION_MONITOR_QUEUE) private readonly monitorQueue: Queue<MonitorJobData>,
  ) {}

  async list(organizationId: string, query: ExecutionQuery): Promise<Paginated<ExecutionDto>> {
    const where: Prisma.ExecutionWhereInput = {
      organizationId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.workflowId ? { workflowId: query.workflowId } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.execution.findMany({
        where,
        include: { workflow: { select: { name: true } } },
        orderBy: { startedAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.execution.count({ where }),
    ]);
    return buildPage(items.map(toExecutionDto), total, query);
  }

  async get(organizationId: string, id: string): Promise<ExecutionDto & { data: unknown }> {
    const execution = await this.prisma.execution.findFirst({
      where: { id, organizationId },
      include: { workflow: { select: { name: true } } },
    });
    if (!execution) throw new NotFoundException('Execution not found');
    return { ...toExecutionDto(execution), data: execution.data ?? null };
  }

  /** Pull recent executions for a workflow from n8n and reconcile local rows. */
  async syncForWorkflow(organizationId: string, workflowId: string): Promise<number> {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id: workflowId, organizationId },
      select: { id: true, n8nWorkflowId: true },
    });
    if (!workflow) throw new NotFoundException('Workflow not found');
    if (!workflow.n8nWorkflowId || !this.n8n.isConfigured()) return 0;

    const remote = await this.n8n.listExecutions(workflow.n8nWorkflowId, 20);
    let synced = 0;
    for (const exec of remote) {
      await this.upsertFromN8n(organizationId, workflowId, exec);
      synced += 1;
    }
    if (synced > 0) {
      await this.prisma.workflow.update({
        where: { id: workflowId },
        data: { lastExecutionAt: new Date() },
      });
    }
    return synced;
  }

  /** Trigger a workflow through its first active webhook and monitor the run. */
  async run(
    organizationId: string,
    actorId: string,
    workflowId: string,
    input: RunWorkflowInput,
  ): Promise<ExecutionDto> {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id: workflowId, organizationId, deletedAt: null },
      include: { webhooks: { where: { active: true }, take: 1 } },
    });
    if (!workflow) throw new NotFoundException('Workflow not found');

    const execution = await this.prisma.execution.create({
      data: {
        organizationId,
        workflowId,
        status: ExecutionStatus.RUNNING,
        mode: ExecutionMode.MANUAL,
      },
    });

    const webhook = workflow.webhooks[0];
    if (webhook && this.n8n.isConfigured()) {
      await this.n8n.triggerWebhook(webhook.path, webhook.method, input.input ?? {});
    }
    this.emit(organizationId, execution);
    await this.enqueueMonitor(organizationId, workflow.id, workflow.n8nWorkflowId, execution.id);
    return toExecutionDto(execution);
  }

  /** Record an inbound webhook hit and forward it to the n8n trigger. */
  async recordFromWebhook(token: string, payload: unknown): Promise<{ accepted: boolean }> {
    const webhook = await this.prisma.webhook.findFirst({
      where: { token, active: true },
      include: { workflow: { select: { id: true, n8nWorkflowId: true } } },
    });
    if (!webhook) throw new NotFoundException('Unknown webhook');

    const execution = await this.prisma.execution.create({
      data: {
        organizationId: webhook.organizationId,
        workflowId: webhook.workflowId,
        status: ExecutionStatus.RUNNING,
        mode: ExecutionMode.WEBHOOK,
      },
    });

    if (this.n8n.isConfigured()) {
      await this.n8n.triggerWebhook(webhook.path, webhook.method, payload);
    }
    this.emit(webhook.organizationId, execution);
    await this.enqueueMonitor(
      webhook.organizationId,
      webhook.workflowId,
      webhook.workflow.n8nWorkflowId,
      execution.id,
    );
    return { accepted: true };
  }

  async retry(organizationId: string, actorId: string, id: string): Promise<ExecutionDto> {
    const original = await this.prisma.execution.findFirst({
      where: { id, organizationId },
      include: { workflow: { include: { webhooks: { where: { active: true }, take: 1 } } } },
    });
    if (!original) throw new NotFoundException('Execution not found');

    const retry = await this.prisma.execution.create({
      data: {
        organizationId,
        workflowId: original.workflowId,
        status: ExecutionStatus.RETRYING,
        mode: ExecutionMode.RETRY,
        retryOfId: original.id,
      },
    });

    const webhook = original.workflow.webhooks[0];
    if (webhook && this.n8n.isConfigured()) {
      await this.n8n.triggerWebhook(webhook.path, webhook.method, {});
    }
    this.emit(organizationId, retry);
    await this.enqueueMonitor(
      organizationId,
      original.workflowId,
      original.workflow.n8nWorkflowId,
      retry.id,
    );
    await this.audit.record({
      action: AuditAction.EXECUTION_RETRIED,
      targetType: 'Execution',
      targetId: retry.id,
      organizationId,
      actorId,
    });
    return toExecutionDto(retry);
  }

  // --- monitor internals (called by the processor) -------------------------

  async enqueueMonitor(
    organizationId: string,
    workflowId: string,
    n8nWorkflowId: string | null,
    executionId: string,
  ): Promise<void> {
    // Best-effort: a queue outage (e.g. Redis down) must not fail the run/retry
    // request. The execution row is already persisted; monitoring degrades only.
    try {
      await this.monitorQueue.add(
        'poll',
        { organizationId, workflowId, n8nWorkflowId, executionId, polls: 0 },
        { removeOnComplete: true, removeOnFail: true },
      );
    } catch (err) {
      this.logger.warn(`Could not enqueue monitor for ${executionId}: ${(err as Error).message}`);
    }
  }

  /**
   * One reconciliation pass for a monitored execution. Returns whether the
   * execution reached a terminal state (so the processor can stop polling).
   */
  async reconcile(job: MonitorJobData): Promise<boolean> {
    const execution = await this.prisma.execution.findUnique({ where: { id: job.executionId } });
    if (!execution) return true;
    if (TERMINAL_EXECUTION_STATUSES.includes(execution.status as ExecutionStatus)) return true;
    if (!job.n8nWorkflowId || !this.n8n.isConfigured()) return false;

    const remote = await this.n8n.listExecutions(job.n8nWorkflowId, 5);
    const match = remote[0]; // newest execution for this workflow
    if (!match) return false;

    const updated = await this.upsertFromN8n(
      job.organizationId,
      job.workflowId,
      match,
      execution.id,
    );
    return TERMINAL_EXECUTION_STATUSES.includes(updated.status as ExecutionStatus);
  }

  // --- helpers -------------------------------------------------------------

  private async upsertFromN8n(
    organizationId: string,
    workflowId: string,
    exec: N8nExecution,
    linkExecutionId?: string,
  ): Promise<Execution> {
    const status = N8nClient.mapStatus(exec);
    const startedAt = exec.startedAt ? new Date(exec.startedAt) : new Date();
    const finishedAt = exec.stoppedAt ? new Date(exec.stoppedAt) : null;
    const durationMs = finishedAt ? finishedAt.getTime() - startedAt.getTime() : null;
    const n8nExecutionId = String(exec.id);
    const error = status === ExecutionStatus.FAILED ? 'Execution failed in n8n' : null;

    const existing = linkExecutionId
      ? await this.prisma.execution.findUnique({ where: { id: linkExecutionId } })
      : await this.prisma.execution.findFirst({
          where: { organizationId, workflowId, n8nExecutionId },
        });

    const data = { status, startedAt, finishedAt, durationMs, n8nExecutionId, error };
    const saved = existing
      ? await this.prisma.execution.update({ where: { id: existing.id }, data })
      : await this.prisma.execution.create({
          data: { organizationId, workflowId, mode: ExecutionMode.TRIGGER, ...data },
        });

    recordExecutionMetric(saved.status as ExecutionStatus, saved.mode as ExecutionMode);

    // Notify on a NEW failure (transition into FAILED), not on every poll.
    const becameFailed =
      saved.status === ExecutionStatus.FAILED &&
      (!existing || existing.status !== ExecutionStatus.FAILED);
    if (becameFailed) {
      const workflow = await this.prisma.workflow.findUnique({
        where: { id: workflowId },
        select: { name: true },
      });
      await this.notifications.create({
        organizationId,
        type: NotificationType.EXECUTION_FAILED,
        title: 'Execution failed',
        message: `Workflow "${workflow?.name ?? workflowId}" failed${error ? `: ${error}` : ''}`,
        level: NotificationLevel.ERROR,
      });
    }

    this.emit(organizationId, saved);
    return saved;
  }

  private emit(organizationId: string, execution: Execution): void {
    this.realtime.emitExecutionStatus(organizationId, {
      executionId: execution.id,
      workflowId: execution.workflowId,
      status: execution.status as ExecutionStatus,
      durationMs: execution.durationMs ?? null,
      startedAt: execution.startedAt.toISOString(),
      finishedAt: execution.finishedAt?.toISOString() ?? null,
      error: execution.error ?? null,
    });
  }
}
