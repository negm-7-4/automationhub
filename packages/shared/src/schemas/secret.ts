import { z } from 'zod';

export const secretKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[A-Z][A-Z0-9_]*$/, 'Use UPPER_SNAKE_CASE (e.g. STRIPE_API_KEY)');

export const createSecretSchema = z.object({
  key: secretKeySchema,
  value: z.string().min(1).max(8192),
  description: z.string().trim().max(300).optional(),
});
export type CreateSecretInput = z.infer<typeof createSecretSchema>;

export const updateSecretSchema = z.object({
  value: z.string().min(1).max(8192),
  description: z.string().trim().max(300).optional(),
});
export type UpdateSecretInput = z.infer<typeof updateSecretSchema>;
