import type { WorkflowConnections, WorkflowNode } from '@automationhub/shared';

/** Payload accepted by the n8n public API when creating/updating a workflow. */
export interface N8nWorkflowPayload {
  name: string;
  nodes: WorkflowNode[];
  connections: WorkflowConnections;
  settings: Record<string, unknown>;
}

export interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  nodes: WorkflowNode[];
  connections: WorkflowConnections;
}

/** n8n execution as returned by GET /executions. */
export interface N8nExecution {
  id: string | number;
  finished: boolean;
  mode: string;
  status?: 'success' | 'error' | 'running' | 'waiting' | 'canceled' | 'new' | 'unknown';
  startedAt: string;
  stoppedAt?: string | null;
  workflowId?: string;
  data?: unknown;
}

export interface N8nExecutionList {
  data: N8nExecution[];
  nextCursor?: string | null;
}
