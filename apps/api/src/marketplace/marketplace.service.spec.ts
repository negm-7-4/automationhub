import { NotFoundException } from '@nestjs/common';
import { WORKFLOW_TYPES } from '@automationhub/shared';
import { MarketplaceService } from './marketplace.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuditService } from '../common/audit/audit.service';
import type { WorkflowsService } from '../workflows/workflows.service';

function makeService(publishedWorkflows: unknown[] = []) {
  const prisma = {
    workflow: {
      findMany: jest.fn().mockResolvedValue(publishedWorkflows),
      findFirst: jest.fn().mockResolvedValue(null),
    },
  } as unknown as PrismaService;
  const workflows = {
    create: jest.fn().mockResolvedValue({ id: 'wf-new', name: 'Created' }),
  } as unknown as WorkflowsService;
  const audit = { record: jest.fn() } as unknown as AuditService;
  return { service: new MarketplaceService(prisma, workflows, audit), workflows };
}

describe('MarketplaceService', () => {
  it('lists all curated templates by default', async () => {
    const { service } = makeService();
    const page = await service.list('org1', { page: 1, pageSize: 100 });
    expect(page.total).toBe(WORKFLOW_TYPES.length);
    expect(page.items.every((i) => i.source === 'curated')).toBe(true);
  });

  it('filters curated templates by search and category', async () => {
    const { service } = makeService();
    const bySearch = await service.list('org1', { page: 1, pageSize: 100, search: 'invoice' });
    expect(bySearch.items.some((i) => i.id === 'invoice-automation')).toBe(true);
    expect(bySearch.total).toBeLessThan(WORKFLOW_TYPES.length);

    const byCategory = await service.list('org1', { page: 1, pageSize: 100, category: 'ai' });
    expect(byCategory.items.length).toBeGreaterThan(0);
  });

  it('merges org-published community templates', async () => {
    const { service } = makeService([
      {
        id: 'wf-1',
        name: 'Team ETL',
        description: 'Nightly sync',
        graph: { nodes: [], connections: {} },
        publishedAt: new Date(),
        organization: { name: 'Acme' },
      },
    ]);
    const page = await service.list('org1', { page: 1, pageSize: 100, source: 'community' });
    expect(page.total).toBe(1);
    expect(page.items[0]).toMatchObject({ source: 'community', publisherName: 'Acme' });
  });

  it('instantiates a curated template through WorkflowsService.create', async () => {
    const { service, workflows } = makeService();
    await service.use('org1', 'user1', 'email-automation', { projectId: 'p1' });
    expect(workflows.create).toHaveBeenCalledWith(
      'org1',
      'user1',
      expect.objectContaining({ templateId: 'email-automation', projectId: 'p1' }),
    );
  });

  it('404s for an unknown item', async () => {
    const { service } = makeService();
    await expect(service.use('org1', 'user1', 'nope', { projectId: 'p1' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
