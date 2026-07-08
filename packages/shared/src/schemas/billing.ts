import { z } from 'zod';
import { PlanTier } from '../enums';

export const createCheckoutSchema = z.object({
  plan: z.enum([PlanTier.PRO, PlanTier.TEAM]),
});
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
