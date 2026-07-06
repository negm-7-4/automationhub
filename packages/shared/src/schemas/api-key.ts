import { z } from 'zod';

export const createApiKeySchema = z.object({
  name: z.string().trim().min(1).max(120),
  /** Optional expiry in days; omit for a non-expiring key. */
  expiresInDays: z.coerce.number().int().min(1).max(365).optional(),
});
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
