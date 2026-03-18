import { z } from 'zod';

export const createItemSchema = z.object({
  name: z.string().min(1).max(255),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'ESSENTIAL']).default('NORMAL'),
  householdId: z.string().uuid(),
  defaultZoneId: z.string().uuid().optional(),
  tag: z
    .object({
      epc: z.string().min(1),
    })
    .optional(),
});

export const updateItemSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'ESSENTIAL']).optional(),
  defaultZoneId: z.string().uuid().nullable().optional(),
});

export const itemParamsSchema = z.object({
  id: z.string().uuid(),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
