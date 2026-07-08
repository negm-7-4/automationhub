import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  CONNECTORS,
  getConnector,
  type MarketplaceItemDto,
  type MarketplaceQuery,
  type Paginated,
  type UseTemplateInput,
  WORKFLOW_TYPES,
  type WorkflowDto,
  workflowGraphSchema,
} from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { buildPage, notDeleted } from '../common/utils/query.util';
import { WorkflowsService } from '../workflows/workflows.service';

/**
 * Marketplace = curated templates (WORKFLOW_TYPES catalog) + workflows the
 * organization published as team templates. Community items stay org-scoped —
 * tenant isolation is never crossed.
 */
@Injectable()
export class MarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workflows: WorkflowsService,
    private readonly audit: AuditService,
  ) {}

  async list(
    organizationId: string,
    query: MarketplaceQuery,
  ): Promise<Paginated<MarketplaceItemDto>> {
    const curated: MarketplaceItemDto[] =
      query.source === 'community'
        ? []
        : WORKFLOW_TYPES.filter((t) => this.matchesCurated(t, query)).map((t) => ({
            id: t.id,
            source: 'curated' as const,
            name: t.name,
            description: t.description,
            connectors: t.connectors,
            nodeCount: t.connectors.length + 1, // + manual trigger
            publisherName: null,
            publishedAt: null,
          }));

    let community: MarketplaceItemDto[] = [];
    if (query.source !== 'curated') {
      const published = await this.prisma.workflow.findMany({
        where: {
          organizationId,
          published: true,
          ...notDeleted,
          ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
        },
        include: { organization: { select: { name: true } } },
        orderBy: { publishedAt: 'desc' },
      });
      community = published.map((w) => {
        const parsed = workflowGraphSchema.safeParse(w.graph);
        const nodes = parsed.success ? parsed.data.nodes : [];
        return {
          id: w.id,
          source: 'community' as const,
          name: w.name,
          description: w.description ?? null,
          connectors: [
            ...new Set(nodes.map((n) => this.connectorIdForNodeType(n.type)).filter(Boolean)),
          ] as string[],
          nodeCount: nodes.length,
          publisherName: w.organization.name,
          publishedAt: w.publishedAt?.toISOString() ?? null,
        };
      });
      if (query.category) {
        community = community.filter((item) =>
          item.connectors.some((c) => getConnector(c)?.category === query.category),
        );
      }
    }

    const all = [...curated, ...community];
    const start = (query.page - 1) * query.pageSize;
    return buildPage(all.slice(start, start + query.pageSize), all.length, query);
  }

  /** Instantiate a marketplace item into a project as a fresh workflow. */
  async use(
    organizationId: string,
    actorId: string,
    itemId: string,
    input: UseTemplateInput,
  ): Promise<WorkflowDto> {
    const curated = WORKFLOW_TYPES.find((t) => t.id === itemId);
    let created: WorkflowDto;

    if (curated) {
      created = await this.workflows.create(organizationId, actorId, {
        name: input.name ?? curated.name,
        projectId: input.projectId,
        folderId: input.folderId,
        templateId: curated.id,
      });
    } else {
      const source = await this.prisma.workflow.findFirst({
        where: { id: itemId, organizationId, published: true, ...notDeleted },
      });
      if (!source) throw new NotFoundException('Template not found');
      const parsed = workflowGraphSchema.safeParse(source.graph);
      created = await this.workflows.create(organizationId, actorId, {
        name: input.name ?? `${source.name} (copy)`,
        projectId: input.projectId,
        folderId: input.folderId,
        graph: parsed.success ? parsed.data : undefined,
      });
    }

    await this.audit.record({
      action: AuditAction.TEMPLATE_USED,
      targetType: 'Workflow',
      targetId: created.id,
      targetName: created.name,
      organizationId,
      actorId,
      metadata: { templateId: itemId },
    });
    return created;
  }

  private matchesCurated(
    template: (typeof WORKFLOW_TYPES)[number],
    query: MarketplaceQuery,
  ): boolean {
    if (query.search) {
      const haystack = `${template.name} ${template.description}`.toLowerCase();
      if (!haystack.includes(query.search.toLowerCase())) return false;
    }
    if (query.category) {
      const categories = template.connectors.map((c) => getConnector(c)?.category);
      if (!categories.includes(query.category)) return false;
    }
    return true;
  }

  /** Reverse lookup: n8n node type -> connector id (for category filtering). */
  private connectorIdForNodeType(nodeType: string): string | undefined {
    return CONNECTORS.find((c) => c.n8nNodeType === nodeType)?.id;
  }
}
