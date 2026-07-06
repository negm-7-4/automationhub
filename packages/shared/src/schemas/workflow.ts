import { z } from 'zod';
import { idSchema } from './common';

// ---------------------------------------------------------------------------
// Workflow graph — a structurally-validated subset of the n8n workflow JSON.
// We validate shape (nodes + connections) without over-constraining node
// parameters, so any real n8n node round-trips losslessly.
// ---------------------------------------------------------------------------

export const workflowNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  typeVersion: z.number().default(1),
  position: z.tuple([z.number(), z.number()]),
  parameters: z.record(z.unknown()).default({}),
  credentials: z.record(z.unknown()).optional(),
  disabled: z.boolean().optional(),
});
export type WorkflowNode = z.infer<typeof workflowNodeSchema>;

/** n8n connection map: source node -> output type -> targets[][]. */
export const workflowConnectionsSchema = z.record(
  z.record(
    z.array(
      z.array(
        z.object({
          node: z.string(),
          type: z.string(),
          index: z.number(),
        }),
      ),
    ),
  ),
);
export type WorkflowConnections = z.infer<typeof workflowConnectionsSchema>;

export const workflowGraphSchema = z.object({
  nodes: z.array(workflowNodeSchema).default([]),
  connections: workflowConnectionsSchema.default({}),
  settings: z.record(z.unknown()).optional(),
});
export type WorkflowGraph = z.infer<typeof workflowGraphSchema>;

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(140),
  description: z.string().trim().max(1000).optional(),
  projectId: idSchema,
  folderId: idSchema.optional(),
  /** Optional starting graph; defaults to an empty canvas. */
  graph: workflowGraphSchema.optional(),
  /** Optional template id to scaffold from (see WORKFLOW_TYPES). */
  templateId: z.string().max(64).optional(),
});
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;

export const updateWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(140).optional(),
  description: z.string().trim().max(1000).optional(),
  folderId: idSchema.nullable().optional(),
  graph: workflowGraphSchema.optional(),
  /** Optimistic-lock guard: the version the client last read. */
  expectedVersion: z.number().int().nonnegative().optional(),
});
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;

export const importWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(140).optional(),
  projectId: idSchema,
  folderId: idSchema.optional(),
  graph: workflowGraphSchema,
});
export type ImportWorkflowInput = z.infer<typeof importWorkflowSchema>;
