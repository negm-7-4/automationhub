import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma, Workflow } from '@prisma/client';
import {
  AuditAction,
  type CreateWorkflowInput,
  type ImportWorkflowInput,
  NotificationLevel,
  NotificationType,
  PlanTier,
  PLAN_LIMITS,
  type UpdateWorkflowInput,
  type WorkflowDto,
  type WorkflowGraph,
  type WorkflowVersionDto,
  WorkflowStatus,
  workflowGraphSchema,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { notDeleted } from '../common/utils/query.util';
import { N8nClient } from '../n8n/n8n.client';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { toWorkflowDto } from './workflow.mapper';
import { toWorkflowVersionDto } from './version.mapper';
import { buildTemplateGraph } from './template.util';

@Injectable()
export class WorkflowsService {
  private readonly logger = new Logger(WorkflowsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly n8n: N8nClient,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(organizationId: string, projectId?: string): Promise<WorkflowDto[]> {
    const workflows = await this.prisma.workflow.findMany({
      where: { organizationId, ...notDeleted, ...(projectId ? { projectId } : {}) },
      orderBy: { updatedAt: 'desc' },
    });
    return workflows.map(toWorkflowDto);
  }

  async get(organizationId: string, id: string): Promise<WorkflowDto> {
    return toWorkflowDto(await this.require(organizationId, id));
  }

  async getGraph(organizationId: string, id: string): Promise<WorkflowGraph> {
    const workflow = await this.require(organizationId, id);
    return this.parseGraph(workflow.graph);
  }

  async create(
    organizationId: string,
    actorId: string,
    input: CreateWorkflowInput,
  ): Promise<WorkflowDto> {
    await this.assertProject(organizationId, input.projectId);
    await this.assertWithinPlan(organizationId);

    const graph: WorkflowGraph = input.templateId
      ? buildTemplateGraph(input.templateId)
      : (input.graph ?? { nodes: [], connections: {}, settings: { executionOrder: 'v1' } });

    let workflow = await this.prisma.workflow.create({
      data: {
        organizationId,
        projectId: input.projectId,
        folderId: input.folderId ?? null,
        name: input.name,
        description: input.description ?? null,
        graph: graph as unknown as Prisma.InputJsonValue,
        status: WorkflowStatus.DRAFT,
        versions: {
          create: {
            version: 1,
            graph: graph as unknown as Prisma.InputJsonValue,
            createdById: actorId,
          },
        },
      },
    });

    workflow = await this.pushToN8n(workflow, graph);

    await this.audit.record({
      action: AuditAction.WORKFLOW_CREATED,
      targetType: 'Workflow',
      targetId: workflow.id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
    return toWorkflowDto(workflow);
  }

  async import(
    organizationId: string,
    actorId: string,
    input: ImportWorkflowInput,
  ): Promise<WorkflowDto> {
    return this.create(organizationId, actorId, {
      name: input.name ?? 'Imported workflow',
      projectId: input.projectId,
      folderId: input.folderId,
      graph: input.graph,
    });
  }

  async update(
    organizationId: string,
    actorId: string,
    id: string,
    input: UpdateWorkflowInput,
  ): Promise<WorkflowDto> {
    const current = await this.require(organizationId, id);

    if (input.expectedVersion !== undefined && input.expectedVersion !== current.version) {
      throw new ConflictException('Workflow was modified by someone else; reload and retry');
    }

    const graph = input.graph ?? this.parseGraph(current.graph);
    const nextVersion = input.graph ? current.version + 1 : current.version;

    let workflow = await this.prisma.workflow.update({
      where: { id },
      data: {
        name: input.name ?? undefined,
        description: input.description ?? undefined,
        folderId: input.folderId === undefined ? undefined : input.folderId,
        graph: graph as unknown as Prisma.InputJsonValue,
        version: nextVersion,
        ...(input.graph
          ? {
              versions: {
                create: {
                  version: nextVersion,
                  graph: graph as unknown as Prisma.InputJsonValue,
                  createdById: actorId,
                },
              },
            }
          : {}),
      },
    });

    if (workflow.n8nWorkflowId && input.graph) {
      try {
        await this.n8n.updateWorkflow(workflow.n8nWorkflowId, workflow.name, graph);
      } catch (err) {
        this.logger.warn(`n8n update failed for ${workflow.id}: ${(err as Error).message}`);
        workflow = await this.setStatus(workflow, WorkflowStatus.ERROR);
      }
    }

    await this.audit.record({
      action: AuditAction.WORKFLOW_UPDATED,
      targetType: 'Workflow',
      targetId: workflow.id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
    return toWorkflowDto(workflow);
  }

  async activate(organizationId: string, actorId: string, id: string): Promise<WorkflowDto> {
    let workflow = await this.require(organizationId, id);
    if (!this.n8n.isConfigured()) {
      throw new ServiceUnavailableException('n8n is not configured; cannot activate');
    }
    if (!workflow.n8nWorkflowId) {
      workflow = await this.pushToN8n(workflow, this.parseGraph(workflow.graph));
    }
    if (!workflow.n8nWorkflowId) {
      throw new ServiceUnavailableException('Failed to create workflow in n8n');
    }

    await this.n8n.activateWorkflow(workflow.n8nWorkflowId);
    workflow = await this.prisma.workflow.update({
      where: { id },
      data: { status: WorkflowStatus.ACTIVE, active: true },
    });

    this.realtime.emitWorkflowStatus(organizationId, {
      workflowId: id,
      status: WorkflowStatus.ACTIVE,
    });
    await this.audit.record({
      action: AuditAction.WORKFLOW_ACTIVATED,
      targetType: 'Workflow',
      targetId: id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
    await this.notifications.create({
      organizationId,
      type: NotificationType.WORKFLOW_ACTIVATED,
      title: 'Workflow activated',
      message: `"${workflow.name}" is now live and listening for triggers.`,
      level: NotificationLevel.SUCCESS,
    });
    return toWorkflowDto(workflow);
  }

  async deactivate(organizationId: string, actorId: string, id: string): Promise<WorkflowDto> {
    let workflow = await this.require(organizationId, id);
    if (workflow.n8nWorkflowId && this.n8n.isConfigured()) {
      await this.n8n.deactivateWorkflow(workflow.n8nWorkflowId);
    }
    workflow = await this.prisma.workflow.update({
      where: { id },
      data: { status: WorkflowStatus.INACTIVE, active: false },
    });

    this.realtime.emitWorkflowStatus(organizationId, {
      workflowId: id,
      status: WorkflowStatus.INACTIVE,
    });
    await this.audit.record({
      action: AuditAction.WORKFLOW_DEACTIVATED,
      targetType: 'Workflow',
      targetId: id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
    return toWorkflowDto(workflow);
  }

  async remove(organizationId: string, actorId: string, id: string): Promise<void> {
    const workflow = await this.require(organizationId, id);
    if (workflow.n8nWorkflowId && this.n8n.isConfigured()) {
      try {
        await this.n8n.deleteWorkflow(workflow.n8nWorkflowId);
      } catch (err) {
        this.logger.warn(`n8n delete failed for ${id}: ${(err as Error).message}`);
      }
    }
    await this.prisma.workflow.update({
      where: { id },
      data: { deletedAt: new Date(), active: false, status: WorkflowStatus.INACTIVE },
    });
    await this.audit.record({
      action: AuditAction.WORKFLOW_DELETED,
      targetType: 'Workflow',
      targetId: id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
  }

  // --- versions --------------------------------------------------------------

  async listVersions(organizationId: string, id: string): Promise<WorkflowVersionDto[]> {
    const workflow = await this.require(organizationId, id);
    const versions = await this.prisma.workflowVersion.findMany({
      where: { workflowId: workflow.id },
      orderBy: { version: 'desc' },
    });
    const creatorIds = [...new Set(versions.map((v) => v.createdById).filter(Boolean))] as string[];
    const creators = creatorIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: creatorIds } },
          select: { id: true, name: true },
        })
      : [];
    const names = new Map(creators.map((u) => [u.id, u.name]));
    return versions.map((v) =>
      toWorkflowVersionDto(
        v,
        workflow.version,
        v.createdById ? (names.get(v.createdById) ?? null) : null,
      ),
    );
  }

  async getVersionGraph(
    organizationId: string,
    id: string,
    version: number,
  ): Promise<WorkflowGraph> {
    const workflow = await this.require(organizationId, id);
    const snapshot = await this.prisma.workflowVersion.findUnique({
      where: { workflowId_version: { workflowId: workflow.id, version } },
    });
    if (!snapshot) throw new NotFoundException('Version not found');
    return this.parseGraph(snapshot.graph);
  }

  /** Restore a snapshot as a NEW version (history is append-only). */
  async restoreVersion(
    organizationId: string,
    actorId: string,
    id: string,
    version: number,
    expectedVersion?: number,
  ): Promise<WorkflowDto> {
    const graph = await this.getVersionGraph(organizationId, id, version);
    const restored = await this.update(organizationId, actorId, id, { graph, expectedVersion });
    await this.audit.record({
      action: AuditAction.WORKFLOW_RESTORED,
      targetType: 'Workflow',
      targetId: id,
      targetName: restored.name,
      organizationId,
      actorId,
      metadata: { restoredFromVersion: version },
    });
    return restored;
  }

  // --- marketplace publishing -------------------------------------------------

  async setPublished(
    organizationId: string,
    actorId: string,
    id: string,
    published: boolean,
  ): Promise<WorkflowDto> {
    const workflow = await this.require(organizationId, id);
    const updated = await this.prisma.workflow.update({
      where: { id: workflow.id },
      data: { published, publishedAt: published ? new Date() : null },
    });
    await this.audit.record({
      action: published ? AuditAction.WORKFLOW_PUBLISHED : AuditAction.WORKFLOW_UNPUBLISHED,
      targetType: 'Workflow',
      targetId: id,
      targetName: workflow.name,
      organizationId,
      actorId,
    });
    return toWorkflowDto(updated);
  }

  // --- helpers -------------------------------------------------------------

  /** Create the workflow in n8n and persist its id + status. Best-effort. */
  private async pushToN8n(workflow: Workflow, graph: WorkflowGraph): Promise<Workflow> {
    if (!this.n8n.isConfigured()) return workflow;
    try {
      const created = await this.n8n.createWorkflow(workflow.name, graph);
      return this.prisma.workflow.update({
        where: { id: workflow.id },
        data: { n8nWorkflowId: String(created.id), status: WorkflowStatus.INACTIVE },
      });
    } catch (err) {
      this.logger.warn(`n8n create failed for ${workflow.id}: ${(err as Error).message}`);
      return this.setStatus(workflow, WorkflowStatus.ERROR);
    }
  }

  private setStatus(workflow: Workflow, status: WorkflowStatus): Promise<Workflow> {
    return this.prisma.workflow.update({ where: { id: workflow.id }, data: { status } });
  }

  private async require(organizationId: string, id: string): Promise<Workflow> {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id, organizationId, ...notDeleted },
    });
    if (!workflow) throw new NotFoundException('Workflow not found');
    return workflow;
  }

  private async assertProject(organizationId: string, projectId: string): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId, ...notDeleted },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');
  }

  private async assertWithinPlan(organizationId: string): Promise<void> {
    const [count, subscription] = await Promise.all([
      this.prisma.workflow.count({ where: { organizationId, ...notDeleted } }),
      this.prisma.subscription.findUnique({ where: { organizationId } }),
    ]);
    const plan = subscription?.plan ?? PlanTier.FREE;
    if (count >= PLAN_LIMITS[plan].workflows) {
      throw new ForbiddenException(`Workflow limit reached for the ${plan} plan`);
    }
  }

  private parseGraph(value: Prisma.JsonValue): WorkflowGraph {
    const parsed = workflowGraphSchema.safeParse(value);
    return parsed.success ? parsed.data : { nodes: [], connections: {}, settings: {} };
  }
}
