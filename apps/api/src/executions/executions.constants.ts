export const EXECUTION_MONITOR_QUEUE = 'execution-monitor';

/** A single poll job for reconciling one execution's status against n8n. */
export interface MonitorJobData {
  executionId: string;
  organizationId: string;
  workflowId: string;
  n8nWorkflowId: string | null;
  polls: number;
}

export const MAX_POLLS = 20;
export const POLL_DELAY_MS = 3_000;
