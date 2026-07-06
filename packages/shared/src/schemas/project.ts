import { z } from 'zod';
import { idSchema } from './common';

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a hex color')
    .optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(120),
  projectId: idSchema,
  parentId: idSchema.optional(),
});
export type CreateFolderInput = z.infer<typeof createFolderSchema>;

export const updateFolderSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parentId: idSchema.nullable().optional(),
});
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>;
