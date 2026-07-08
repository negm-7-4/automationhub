import { z } from 'zod';

/** Restore is destructive-ish: client must echo the live version it saw. */
export const restoreWorkflowVersionSchema = z.object({
  expectedVersion: z.number().int().nonnegative().optional(),
});
export type RestoreWorkflowVersionInput = z.infer<typeof restoreWorkflowVersionSchema>;
