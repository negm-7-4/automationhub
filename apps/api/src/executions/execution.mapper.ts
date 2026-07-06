import { type ExecutionDto, type ExecutionMode, type ExecutionStatus } from '@automationhub/shared';
import type { Execution, Workflow } from '@prisma/client';

export function toExecutionDto(
  execution: Execution & { workflow?: Pick<Workflow, 'name'> | null },
): ExecutionDto {
  return {
    id: execution.id,
    workflowId: execution.workflowId,
    workflowName: execution.workflow?.name ?? '',
    status: execution.status as ExecutionStatus,
    mode: execution.mode as ExecutionMode,
    durationMs: execution.durationMs ?? null,
    startedAt: execution.startedAt.toISOString(),
    finishedAt: execution.finishedAt?.toISOString() ?? null,
    error: execution.error ?? null,
    n8nExecutionId: execution.n8nExecutionId ?? null,
  };
}
