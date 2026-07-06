import { z } from 'zod';
import { ExecutionStatus } from '../enums';
import { paginationQuerySchema } from './common';

export const executionQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      ExecutionStatus.PENDING,
      ExecutionStatus.RUNNING,
      ExecutionStatus.SUCCESS,
      ExecutionStatus.FAILED,
      ExecutionStatus.CANCELED,
      ExecutionStatus.WAITING,
      ExecutionStatus.RETRYING,
    ])
    .optional(),
  workflowId: z.string().min(1).optional(),
});
export type ExecutionQuery = z.infer<typeof executionQuerySchema>;

/** Payload accepted by the manual "run now" endpoint. */
export const runWorkflowSchema = z.object({
  input: z.record(z.unknown()).optional(),
});
export type RunWorkflowInput = z.infer<typeof runWorkflowSchema>;
