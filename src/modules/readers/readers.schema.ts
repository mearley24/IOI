import { z } from 'zod';

export const createReaderSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(['RFID_PORTAL', 'RFID_ZONE', 'NFC_READER', 'MANUAL']),
  zoneId: z.string().uuid(),
  householdId: z.string().uuid(),
});

export type CreateReaderInput = z.infer<typeof createReaderSchema>;
