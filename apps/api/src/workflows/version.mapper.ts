import { type WorkflowVersionDto, workflowGraphSchema } from '@automationhub/shared';
import type { WorkflowVersion } from '@prisma/client';

export function toWorkflowVersionDto(
  version: WorkflowVersion,
  currentVersion: number,
  createdByName: string | null,
): WorkflowVersionDto {
  const parsed = workflowGraphSchema.safeParse(version.graph);
  return {
    id: version.id,
    version: version.version,
    nodeCount: parsed.success ? parsed.data.nodes.length : 0,
    createdByName,
    createdAt: version.createdAt.toISOString(),
    isCurrent: version.version === currentVersion,
  };
}
