import { AiProvider, workflowGraphSchema } from '@automationhub/shared';
import { AiService } from './ai.service';
import { KnowledgeService } from './knowledge.service';
import type { AppConfig } from '../config/app.config';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuditService } from '../common/audit/audit.service';

function makeService(env: Record<string, string> = {}) {
  const config = {
    get: (k: string) => env[k] ?? '',
  } as unknown as AppConfig;
  const prisma = {
    aiUsage: { create: jest.fn().mockResolvedValue({}), findMany: jest.fn().mockResolvedValue([]) },
    workflow: { findMany: jest.fn().mockResolvedValue([]) },
  } as unknown as PrismaService;
  const audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  return new AiService(config, prisma, audit, new KnowledgeService(prisma));
}

describe('AiService', () => {
  it('falls back to a deterministic template graph when no AI key is configured', async () => {
    const service = makeService();
    const result = await service.generateWorkflow(
      'org1',
      'user1',
      'send slack message on github ci failure',
    );

    expect(result.provider).toBe(AiProvider.FALLBACK);
    expect(result.graph.nodes.length).toBeGreaterThan(0);
    expect(workflowGraphSchema.safeParse(result.graph).success).toBe(true);
    // Keyword match should land on the GitHub CI notifications template.
    expect(result.summary.toLowerCase()).toContain('github');
  });

  it('produces a valid graph for any prompt (never throws)', async () => {
    const service = makeService();
    const result = await service.generateWorkflow('org1', 'user1', 'xyzzy quux unrelated words');
    expect(workflowGraphSchema.safeParse(result.graph).success).toBe(true);
    expect(result.graph.nodes[0].type).toContain('Trigger');
  });

  it('explains a graph deterministically without a provider', async () => {
    const service = makeService();
    const graph = {
      nodes: [
        {
          id: 't',
          name: 'Manual Trigger',
          type: 'n8n-nodes-base.manualTrigger',
          typeVersion: 1,
          position: [240, 300] as [number, number],
          parameters: {},
        },
        {
          id: 'a',
          name: 'Slack',
          type: 'n8n-nodes-base.slack',
          typeVersion: 1,
          position: [480, 300] as [number, number],
          parameters: {},
        },
      ],
      connections: {},
    };
    const result = await service.explainWorkflow('org1', graph);
    expect(result.provider).toBe(AiProvider.FALLBACK);
    expect(result.explanation).toContain('2 steps');
    expect(result.explanation).toContain('Slack');
  });

  it('uses a configured provider and validates its JSON output', async () => {
    const service = makeService({ ANTHROPIC_API_KEY: 'key' });
    const validGraph = {
      nodes: [
        {
          id: 'trigger',
          name: 'Webhook',
          type: 'n8n-nodes-base.webhook',
          typeVersion: 1,
          position: [240, 300],
          parameters: {},
        },
        {
          id: 'n1',
          name: 'Slack',
          type: 'n8n-nodes-base.slack',
          typeVersion: 1,
          position: [480, 300],
          parameters: {},
        },
      ],
      connections: { Webhook: { main: [[{ node: 'Slack', type: 'main', index: 0 }]] } },
    };
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [{ type: 'text', text: '```json\n' + JSON.stringify(validGraph) + '\n```' }],
          usage: { input_tokens: 10, output_tokens: 20 },
        }),
        { status: 200 },
      ),
    );

    const result = await service.generateWorkflow('org1', 'user1', 'notify slack from a webhook');
    expect(result.provider).toBe('anthropic');
    expect(result.graph.nodes).toHaveLength(2);
    jest.restoreAllMocks();
  });

  it('falls back when the provider returns unusable output', async () => {
    const service = makeService({ OPENAI_API_KEY: 'key' });
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'sorry, no' } }] }), {
        status: 200,
      }),
    );
    const result = await service.generateWorkflow('org1', 'user1', 'email automation drip');
    expect(result.provider).toBe(AiProvider.FALLBACK);
    expect(workflowGraphSchema.safeParse(result.graph).success).toBe(true);
    jest.restoreAllMocks();
  });
});
