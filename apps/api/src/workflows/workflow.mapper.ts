import { type WorkflowDto, type WorkflowStatus } from '@automationhub/shared';
import type { Workflow } from '@prisma/client';

export function toWorkflowDto(workflow: Workflow): WorkflowDto {
  return {
    id: workflow.id,
    name: workflow.name,
    description: workflow.description ?? null,
    status: workflow.status as WorkflowStatus,
    projectId: workflow.projectId,
    folderId: workflow.folderId ?? null,
    n8nWorkflowId: workflow.n8nWorkflowId ?? null,
    version: workflow.version,
    active: workflow.active,
    createdAt: workflow.createdAt.toISOString(),
    updatedAt: workflow.updatedAt.toISOString(),
    lastExecutionAt: workflow.lastExecutionAt?.toISOString() ?? null,
  };
}
