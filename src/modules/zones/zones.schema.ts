import { z } from 'zod';

export const createZoneSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(['DOORWAY', 'STORAGE', 'PERSONAL', 'VEHICLE', 'UNKNOWN']),
  householdId: z.string().uuid(),
});

export const zoneParamsSchema = z.object({
  id: z.string().uuid(),
});

export type CreateZoneInput = z.infer<typeof createZoneSchema>;
