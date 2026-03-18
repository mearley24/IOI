import { z } from 'zod';

export const createKitSchema = z.object({
  name: z.string().min(1).max(255),
  householdId: z.string().uuid(),
  itemIds: z.array(z.string().uuid()).optional(),
});

export type CreateKitInput = z.infer<typeof createKitSchema>;
