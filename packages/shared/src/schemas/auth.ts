import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email().max(255);

/** Strong-ish password policy shared by API DTOs and the web forms. */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[0-9]/, 'Must include a number');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1).max(120),
  /** Optional org name; when omitted a personal org is created. */
  organizationName: z.string().trim().min(1).max(120).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});
export type RefreshInput = z.infer<typeof refreshSchema>;

/** One-time TOTP code from an authenticator app. */
export const mfaCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app'),
});
export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;

/** Second step of a login that requires MFA. */
export const mfaVerifySchema = mfaCodeSchema.extend({
  mfaToken: z.string().min(1),
});
export type MfaVerifyInput = z.infer<typeof mfaVerifySchema>;
