import { Injectable } from '@nestjs/common';
import { CONNECTORS, WORKFLOW_TYPES, type KnowledgeMatchDto } from '@automationhub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { notDeleted } from '../common/utils/query.util';

export interface KnowledgeDoc {
  id: string;
  kind: 'connector' | 'template' | 'workflow';
  title: string;
  text: string;
}

interface ScoredDoc extends KnowledgeDoc {
  score: number;
}

// BM25 constants — standard values from the literature.
const K1 = 1.2;
const B = 0.75;

/**
 * Retrieval layer grounding the AI assistant (RAG). The corpus is the connector
 * catalog, the curated workflow templates, and the organization's own workflows.
 * Scoring is BM25 — deterministic, keyless, and fast for a corpus this size.
 * Swapping in vector embeddings later only changes `rank()`, not callers.
 */
@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  /** Static docs (connectors + templates) — computed once per process. */
  private static readonly STATIC_DOCS: KnowledgeDoc[] = [
    ...CONNECTORS.map((c) => ({
      id: `connector:${c.id}`,
      kind: 'connector' as const,
      title: c.name,
      text: `${c.name} ${c.category} connector (${c.id}). n8n node type: ${c.n8nNodeType}.${c.requiresAuth ? ' Requires stored credentials.' : ''}`,
    })),
    ...WORKFLOW_TYPES.map((t) => ({
      id: `template:${t.id}`,
      kind: 'template' as const,
      title: t.name,
      text: `${t.name} template. ${t.description} Uses: ${t.connectors.join(', ')}.`,
    })),
  ];

  /** Top-k documents for a query, scoped to an organization's corpus. */
  async retrieve(organizationId: string, query: string, k = 6): Promise<KnowledgeMatchDto[]> {
    const workflows = await this.prisma.workflow.findMany({
      where: { organizationId, ...notDeleted },
      select: { id: true, name: true, description: true, graph: true },
      take: 200,
    });
    const workflowDocs: KnowledgeDoc[] = workflows.map((w) => {
      const nodes = this.nodeTypes(w.graph);
      return {
        id: `workflow:${w.id}`,
        kind: 'workflow',
        title: w.name,
        text: `${w.name}. ${w.description ?? ''} Existing workflow in this workspace using: ${nodes.join(', ')}.`,
      };
    });

    return this.rank(query, [...KnowledgeService.STATIC_DOCS, ...workflowDocs], k).map((d) => ({
      id: d.id,
      kind: d.kind,
      title: d.title,
      snippet: d.text.slice(0, 240),
      score: Number(d.score.toFixed(4)),
    }));
  }

  /** Same ranking restricted to the curated templates (used by AI fallback). */
  bestTemplate(query: string): string | null {
    const templates = KnowledgeService.STATIC_DOCS.filter((d) => d.kind === 'template');
    const [top] = this.rank(query, templates, 1);
    return top && top.score > 0 ? top.id.replace(/^template:/, '') : null;
  }

  /** Compact context block injected into generation prompts. */
  async contextFor(organizationId: string, query: string): Promise<string> {
    const matches = await this.retrieve(organizationId, query, 6);
    if (matches.length === 0) return '';
    const lines = matches.map((m) => `- [${m.kind}] ${m.title}: ${m.snippet}`);
    return `Relevant knowledge for this workspace:\n${lines.join('\n')}`;
  }

  // --- BM25 ------------------------------------------------------------------

  private rank(query: string, docs: KnowledgeDoc[], k: number): ScoredDoc[] {
    const queryTerms = this.tokenize(query);
    if (queryTerms.length === 0 || docs.length === 0) return [];

    const tokenized = docs.map((d) => this.tokenize(`${d.title} ${d.text}`));
    const avgLen = tokenized.reduce((a, t) => a + t.length, 0) / tokenized.length;

    // Document frequency per query term.
    const df = new Map<string, number>();
    for (const term of new Set(queryTerms)) {
      df.set(term, tokenized.filter((tokens) => tokens.includes(term)).length);
    }

    const scored: ScoredDoc[] = docs.map((doc, i) => {
      const tokens = tokenized[i];
      const counts = new Map<string, number>();
      for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);

      let score = 0;
      for (const term of new Set(queryTerms)) {
        const tf = counts.get(term) ?? 0;
        if (tf === 0) continue;
        const idf = Math.log(1 + (docs.length - df.get(term)! + 0.5) / (df.get(term)! + 0.5));
        score += (idf * (tf * (K1 + 1))) / (tf + K1 * (1 - B + (B * tokens.length) / avgLen));
      }
      return { ...doc, score };
    });

    return scored
      .filter((d) => d.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2);
  }

  private nodeTypes(graph: unknown): string[] {
    if (!graph || typeof graph !== 'object') return [];
    const nodes = (graph as { nodes?: Array<{ type?: string }> }).nodes;
    if (!Array.isArray(nodes)) return [];
    return [...new Set(nodes.map((n) => n.type).filter((t): t is string => Boolean(t)))];
  }
}
