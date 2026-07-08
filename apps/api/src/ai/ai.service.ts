import { Injectable, Logger } from '@nestjs/common';
import {
  type AiExplainResultDto,
  type AiGenerateResultDto,
  AiProvider,
  type AiUsageDto,
  AuditAction,
  CONNECTORS,
  getConnector,
  WORKFLOW_TYPES,
  type WorkflowGraph,
  workflowGraphSchema,
} from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { buildTemplateGraph } from '../workflows/template.util';
import type { AiCompletionProvider } from './providers/provider.types';
import { AnthropicProvider } from './providers/anthropic.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { OpenAiProvider } from './providers/openai.provider';

const GENERATE_SYSTEM = `You design n8n workflow graphs. Reply with ONLY a JSON object, no prose, no markdown fences:
{"nodes":[{"id":"string","name":"unique string","type":"n8n node type","typeVersion":1,"position":[x,y],"parameters":{}}],"connections":{"<source node NAME>":{"main":[[{"node":"<target node NAME>","type":"main","index":0}]]}}}
Rules: start with exactly one trigger node (n8n-nodes-base.manualTrigger, n8n-nodes-base.webhook or n8n-nodes-base.scheduleTrigger). Use ONLY these node types for actions: ${CONNECTORS.map((c) => c.n8nNodeType).join(', ')}. Position nodes left-to-right 240px apart starting at [240,300]. Connections are keyed by node NAME, not id. 3-6 nodes total.`;

const EXPLAIN_SYSTEM =
  'You explain n8n workflow graphs to non-technical users. Be concise: what triggers it, what each step does, what the outcome is. Plain text, max 150 words.';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Resolve the active provider; null means fallback (no keys configured). */
  private resolveProvider(): AiCompletionProvider | null {
    const preference = this.config.get('AI_PROVIDER');
    const anthropicKey = this.config.get('ANTHROPIC_API_KEY');
    const openaiKey = this.config.get('OPENAI_API_KEY');
    const geminiKey = this.config.get('GEMINI_API_KEY');

    const byName: Record<string, AiCompletionProvider | null> = {
      [AiProvider.ANTHROPIC]: anthropicKey ? new AnthropicProvider(anthropicKey) : null,
      [AiProvider.OPENAI]: openaiKey ? new OpenAiProvider(openaiKey) : null,
      [AiProvider.GEMINI]: geminiKey ? new GeminiProvider(geminiKey) : null,
    };
    if (preference && byName[preference]) return byName[preference];
    return byName[AiProvider.ANTHROPIC] ?? byName[AiProvider.OPENAI] ?? byName[AiProvider.GEMINI];
  }

  async generateWorkflow(
    organizationId: string,
    actorId: string,
    prompt: string,
  ): Promise<AiGenerateResultDto> {
    const provider = this.resolveProvider();
    let result: AiGenerateResultDto;

    if (provider) {
      try {
        const completion = await provider.complete(GENERATE_SYSTEM, prompt);
        const graph = this.parseGraph(completion.text);
        await this.trackUsage(
          organizationId,
          provider,
          'generate-workflow',
          completion.inputTokens,
          completion.outputTokens,
        );
        result = graph
          ? { graph, provider: provider.name, summary: this.describeGraph(graph) }
          : this.fallbackGenerate(prompt); // model returned unusable JSON
      } catch (err) {
        this.logger.warn(`AI generate failed via ${provider.name}: ${(err as Error).message}`);
        result = this.fallbackGenerate(prompt);
      }
    } else {
      result = this.fallbackGenerate(prompt);
    }

    await this.audit.record({
      action: AuditAction.AI_WORKFLOW_GENERATED,
      targetType: 'Workflow',
      targetName: prompt.slice(0, 80),
      organizationId,
      actorId,
      metadata: { provider: result.provider },
    });
    return result;
  }

  async explainWorkflow(organizationId: string, graph: WorkflowGraph): Promise<AiExplainResultDto> {
    const provider = this.resolveProvider();
    if (provider) {
      try {
        const completion = await provider.complete(
          EXPLAIN_SYSTEM,
          JSON.stringify({
            nodes: graph.nodes.map((n) => ({ name: n.name, type: n.type })),
            connections: graph.connections,
          }),
        );
        await this.trackUsage(
          organizationId,
          provider,
          'explain-workflow',
          completion.inputTokens,
          completion.outputTokens,
        );
        if (completion.text.trim()) {
          return { explanation: completion.text.trim(), provider: provider.name };
        }
      } catch (err) {
        this.logger.warn(`AI explain failed via ${provider.name}: ${(err as Error).message}`);
      }
    }
    return { explanation: this.describeGraph(graph), provider: AiProvider.FALLBACK };
  }

  async usage(organizationId: string, limit = 50): Promise<AiUsageDto[]> {
    const rows = await this.prisma.aiUsage.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => ({
      provider: r.provider,
      operation: r.operation,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  // --- internals ---------------------------------------------------------------

  /** Deterministic generation: best-matching curated template by keyword overlap. */
  private fallbackGenerate(prompt: string): AiGenerateResultDto {
    const words = new Set(
      prompt
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 2),
    );
    let best = WORKFLOW_TYPES[0];
    let bestScore = -1;
    for (const template of WORKFLOW_TYPES) {
      const haystack =
        `${template.id} ${template.name} ${template.description} ${template.connectors.join(' ')}`
          .toLowerCase()
          .split(/[^a-z0-9]+/);
      const score = haystack.reduce((acc, w) => acc + (words.has(w) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        best = template;
      }
    }
    const graph = buildTemplateGraph(best.id);
    return {
      graph,
      provider: AiProvider.FALLBACK,
      summary: `Scaffolded from the "${best.name}" template (no AI key configured): ${best.description}`,
    };
  }

  /** Parse model output into a validated WorkflowGraph, or null when unusable. */
  private parseGraph(text: string): WorkflowGraph | null {
    const cleaned = text
      .trim()
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      const candidate: unknown = JSON.parse(cleaned.slice(start, end + 1));
      const parsed = workflowGraphSchema.safeParse(candidate);
      if (!parsed.success || parsed.data.nodes.length === 0) return null;
      // Only allow known node types (trigger core types or catalog connectors).
      const allowed = new Set([
        'n8n-nodes-base.manualTrigger',
        'n8n-nodes-base.webhook',
        'n8n-nodes-base.scheduleTrigger',
        ...CONNECTORS.map((c) => c.n8nNodeType),
      ]);
      if (!parsed.data.nodes.every((n) => allowed.has(n.type))) return null;
      return parsed.data;
    } catch {
      return null;
    }
  }

  private describeGraph(graph: WorkflowGraph): string {
    if (graph.nodes.length === 0) return 'Empty workflow — add nodes to get started.';
    const names = graph.nodes.map((n) => {
      const connector = CONNECTORS.find((c) => c.n8nNodeType === n.type);
      return connector?.name ?? n.name;
    });
    const categories = [
      ...new Set(
        graph.nodes
          .map((n) => CONNECTORS.find((c) => c.n8nNodeType === n.type))
          .filter(Boolean)
          .map((c) => getConnector(c!.id)?.category)
          .filter(Boolean),
      ),
    ];
    return `This workflow has ${graph.nodes.length} steps: ${names.join(' → ')}.${
      categories.length ? ` It touches: ${categories.join(', ')}.` : ''
    }`;
  }

  private async trackUsage(
    organizationId: string,
    provider: AiCompletionProvider,
    operation: string,
    inputTokens: number,
    outputTokens: number,
  ): Promise<void> {
    try {
      await this.prisma.aiUsage.create({
        data: {
          organizationId,
          provider: provider.name,
          model: provider.model,
          operation,
          inputTokens,
          outputTokens,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to track AI usage: ${(err as Error).message}`);
    }
  }
}
