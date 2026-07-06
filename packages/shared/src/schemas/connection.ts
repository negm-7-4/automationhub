import { z } from 'zod';
import { CONNECTOR_IDS } from '../constants';

export const createConnectionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  connectorId: z.string().refine((v) => CONNECTOR_IDS.includes(v), 'Unknown connector'),
  /** Arbitrary credential map; encrypted at rest before persistence. */
  credentials: z
    .record(z.string())
    .refine((c) => Object.keys(c).length > 0, 'Credentials required'),
});
export type CreateConnectionInput = z.infer<typeof createConnectionSchema>;
