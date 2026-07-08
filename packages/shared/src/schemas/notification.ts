import { z } from 'zod';
import { paginationQuerySchema } from './common';

export const notificationQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z.coerce.boolean().default(false),
});
export type NotificationQuery = z.infer<typeof notificationQuerySchema>;
