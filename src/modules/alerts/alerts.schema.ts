import { z } from 'zod';

export const alertsQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(50),
  itemId: z.string().uuid().optional(),
  severity: z.enum(['INFO', 'WARNING', 'CRITICAL']).optional(),
});

export type AlertsQuery = z.infer<typeof alertsQuerySchema>;
