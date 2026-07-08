import type { ExecutionMode, ExecutionStatus } from '@automationhub/shared';
import { executionsTotal } from './metrics.registry';

/** Record one observed execution status. Never throws. */
export function recordExecutionMetric(status: ExecutionStatus, mode: ExecutionMode): void {
  try {
    executionsTotal.inc({ status, mode });
  } catch {
    /* metrics must never break the request path */
  }
}
