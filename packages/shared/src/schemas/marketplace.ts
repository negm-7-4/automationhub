import { z } from 'zod';
import { idSchema, paginationQuerySchema } from './common';

export const marketplaceQuerySchema = paginationQuerySchema.extend({
  category: z
    .enum([
      'ai',
      'communication',
      'productivity',
      'developer',
      'commerce',
      'database',
      'storage',
      'marketing',
      'core',
    ])
    .optional(),
  source: z.enum(['curated', 'community']).optional(),
});
export type MarketplaceQuery = z.infer<typeof marketplaceQuerySchema>;

/** Instantiate a marketplace item (curated template or community workflow). */
export const useTemplateSchema = z.object({
  projectId: idSchema,
  folderId: idSchema.optional(),
  name: z.string().trim().min(1).max(140).optional(),
});
export type UseTemplateInput = z.infer<typeof useTemplateSchema>;
