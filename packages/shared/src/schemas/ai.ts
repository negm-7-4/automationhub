import { z } from 'zod';
import { workflowGraphSchema } from './workflow';

export const generateWorkflowSchema = z.object({
  prompt: z.string().trim().min(4).max(2000),
});
export type GenerateWorkflowInput = z.infer<typeof generateWorkflowSchema>;

export const explainWorkflowSchema = z.object({
  graph: workflowGraphSchema,
});
export type ExplainWorkflowInput = z.infer<typeof explainWorkflowSchema>;
