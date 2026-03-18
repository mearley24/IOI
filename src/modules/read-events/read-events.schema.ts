import { z } from 'zod';

export const createReadEventSchema = z.object({
  readerId: z.string().min(1),
  epc: z.string().min(1),
  antennaPort: z.number().int().optional(),
  rssi: z.number().optional(),
  phase: z.number().optional(),
  directionHint: z.enum(['in', 'out']).nullable().optional(),
  timestamp: z.coerce.date(),
});

export type CreateReadEventInput = z.infer<typeof createReadEventSchema>;
