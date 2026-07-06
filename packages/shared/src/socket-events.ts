// ---------------------------------------------------------------------------
// Socket.io event contract shared by the realtime gateway and the web client.
// ---------------------------------------------------------------------------
import type { ExecutionStatus, WorkflowStatus } from './enums';

export const SOCKET_EVENTS = {
  EXECUTION_STATUS: 'execution.status',
  WORKFLOW_STATUS: 'workflow.status',
  NOTIFICATION: 'notification',
} as const;

export interface ExecutionStatusEvent {
  executionId: string;
  workflowId: string;
  status: ExecutionStatus;
  durationMs: number | null;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
}

export interface WorkflowStatusEvent {
  workflowId: string;
  status: WorkflowStatus;
}

export interface NotificationEvent {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
}

/** Server -> client event map (typed both ends). */
export interface ServerToClientEvents {
  [SOCKET_EVENTS.EXECUTION_STATUS]: (payload: ExecutionStatusEvent) => void;
  [SOCKET_EVENTS.WORKFLOW_STATUS]: (payload: WorkflowStatusEvent) => void;
  [SOCKET_EVENTS.NOTIFICATION]: (payload: NotificationEvent) => void;
}

export interface ClientToServerEvents {
  'workflow.subscribe': (workflowId: string) => void;
  'workflow.unsubscribe': (workflowId: string) => void;
}
