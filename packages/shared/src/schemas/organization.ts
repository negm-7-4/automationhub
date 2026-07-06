import { z } from 'zod';
import { MembershipRole } from '../enums';
import { emailSchema } from './auth';

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(48)
  .regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers and hyphens');

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: slugSchema.optional(),
});
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: z.enum([MembershipRole.ADMIN, MembershipRole.MEMBER]).default(MembershipRole.MEMBER),
});
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export const updateMemberRoleSchema = z.object({
  role: z.enum([MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.MEMBER]),
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
