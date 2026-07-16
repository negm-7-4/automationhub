import { KnowledgeService } from './knowledge.service';
import type { PrismaService } from '../prisma/prisma.service';

function makeService(workflows: Array<Record<string, unknown>> = []) {
  const prisma = {
    workflow: { findMany: jest.fn().mockResolvedValue(workflows) },
  } as unknown as PrismaService;
  return new KnowledgeService(prisma);
}

describe('KnowledgeService', () => {
  it('retrieves connector and template docs relevant to the query', async () => {
    const service = makeService();
    const matches = await service.retrieve('org1', 'send a slack message to a channel');

    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].title.toLowerCase()).toContain('slack');
    // Every match carries a positive BM25 score, sorted descending.
    const scores = matches.map((m) => m.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(scores.every((s) => s > 0)).toBe(true);
  });

  it('includes the organization workflows in the corpus', async () => {
    const service = makeService([
      {
        id: 'wf1',
        name: 'Invoice chaser cadence',
        description: 'Chases unpaid invoices via email',
        graph: { nodes: [{ type: 'n8n-nodes-base.gmail' }] },
      },
    ]);
    const matches = await service.retrieve('org1', 'chase unpaid invoices cadence');
    expect(matches.some((m) => m.kind === 'workflow' && m.id === 'workflow:wf1')).toBe(true);
  });

  it('returns nothing for an unrelated query instead of noise', async () => {
    const service = makeService();
    const matches = await service.retrieve('org1', 'zzzxq qqqzz nonexistent');
    expect(matches).toEqual([]);
  });

  it('is deterministic for the same input', async () => {
    const service = makeService();
    const a = await service.retrieve('org1', 'sync stripe payments to a spreadsheet');
    const b = await service.retrieve('org1', 'sync stripe payments to a spreadsheet');
    expect(a).toEqual(b);
  });

  it('bestTemplate picks a sensible curated template', () => {
    const service = makeService();
    const id = service.bestTemplate('post to slack when a github action fails');
    expect(id).toBeTruthy();
  });
});
