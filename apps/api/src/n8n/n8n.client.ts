import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  ExecutionStatus,
  type WorkflowConnections,
  type WorkflowGraph,
} from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import type { N8nExecution, N8nExecutionList, N8nWorkflow, N8nWorkflowPayload } from './n8n.types';

export class N8nError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'N8nError';
  }
}

/**
 * Typed REST client for the self-hosted n8n public API (v1). All calls are
 * authenticated with X-N8N-API-KEY, time-boxed with AbortController, and retried
 * once on transient network failure. No mock/placeholder endpoints — this is the
 * real contract used against a running n8n instance.
 */
@Injectable()
export class N8nClient {
  private readonly logger = new Logger(N8nClient.name);
  private readonly timeoutMs = 15_000;

  constructor(private readonly config: AppConfig) {}

  isConfigured(): boolean {
    return this.config.n8nConfigured;
  }

  private get baseUrl(): string {
    return this.config.get('N8N_BASE_URL').replace(/\/$/, '');
  }

  private async request<T>(method: string, path: string, body?: unknown, attempt = 0): Promise<T> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('n8n is not configured (missing N8N_API_KEY)');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}/api/v1${path}`, {
        method,
        signal: controller.signal,
        headers: {
          'X-N8N-API-KEY': this.config.get('N8N_API_KEY'),
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new N8nError(
          `n8n ${method} ${path} failed: ${response.status} ${text}`,
          response.status,
        );
      }
      if (response.status === 204) return undefined as T;
      return (await response.json()) as T;
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const isNetwork = !(err instanceof N8nError);
      if ((isAbort || isNetwork) && attempt < 1) {
        this.logger.warn(`Retrying n8n ${method} ${path} after error: ${(err as Error).message}`);
        return this.request<T>(method, path, body, attempt + 1);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Health probe used by the health module. */
  async ping(): Promise<boolean> {
    try {
      await this.request('GET', '/workflows?limit=1');
      return true;
    } catch {
      return false;
    }
  }

  async createWorkflow(name: string, graph: WorkflowGraph): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>('POST', '/workflows', this.toPayload(name, graph));
  }

  async updateWorkflow(id: string, name: string, graph: WorkflowGraph): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>('PUT', `/workflows/${id}`, this.toPayload(name, graph));
  }

  async deleteWorkflow(id: string): Promise<void> {
    await this.request<void>('DELETE', `/workflows/${id}`);
  }

  async activateWorkflow(id: string): Promise<void> {
    await this.request<void>('POST', `/workflows/${id}/activate`);
  }

  async deactivateWorkflow(id: string): Promise<void> {
    await this.request<void>('POST', `/workflows/${id}/deactivate`);
  }

  async listExecutions(n8nWorkflowId: string, limit = 20): Promise<N8nExecution[]> {
    const result = await this.request<N8nExecutionList>(
      'GET',
      `/executions?workflowId=${encodeURIComponent(n8nWorkflowId)}&limit=${limit}&includeData=false`,
    );
    return result.data ?? [];
  }

  async getExecution(id: string): Promise<N8nExecution> {
    return this.request<N8nExecution>(
      'GET',
      `/executions/${encodeURIComponent(id)}?includeData=true`,
    );
  }

  /**
   * Invoke a workflow's webhook trigger. n8n webhooks are public (no API key),
   * served from N8N_WEBHOOK_URL/webhook/<path>. Used for webhook-driven runs and
   * retries. Fire-and-monitor: the resulting execution is reconciled by polling.
   */
  async triggerWebhook(path: string, method: string, payload: unknown): Promise<void> {
    const base = this.config.get('N8N_WEBHOOK_URL').replace(/\/$/, '');
    const url = `${base}/webhook/${path.replace(/^\//, '')}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, {
        method: (method || 'POST').toUpperCase(),
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload ?? {}),
      });
      if (!response.ok && response.status !== 404) {
        this.logger.warn(`n8n webhook ${path} returned ${response.status}`);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  private toPayload(name: string, graph: WorkflowGraph): N8nWorkflowPayload {
    return {
      name,
      nodes: graph.nodes ?? [],
      connections: (graph.connections ?? {}) as WorkflowConnections,
      settings: (graph.settings as Record<string, unknown>) ?? { executionOrder: 'v1' },
    };
  }

  /** Normalize an n8n execution status into our ExecutionStatus enum. */
  static mapStatus(execution: N8nExecution): ExecutionStatus {
    switch (execution.status) {
      case 'success':
        return ExecutionStatus.SUCCESS;
      case 'error':
        return ExecutionStatus.FAILED;
      case 'running':
        return ExecutionStatus.RUNNING;
      case 'waiting':
        return ExecutionStatus.WAITING;
      case 'canceled':
        return ExecutionStatus.CANCELED;
      default:
        return execution.finished ? ExecutionStatus.SUCCESS : ExecutionStatus.RUNNING;
    }
  }
}
