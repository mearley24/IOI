import type { Item, ItemPriority } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const itemsRepository = {
  async findAll(): Promise<Item[]> {
    return prisma.item.findMany({
      include: {
        tags: true,
        state: { include: { currentZone: true } },
        defaultZone: true,
      },
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: string) {
    return prisma.item.findUnique({
      where: { id },
      include: {
        tags: true,
        state: { include: { currentZone: true } },
        defaultZone: true,
        kitItems: { include: { kit: true } },
      },
    });
  },

  async findStateByItemId(itemId: string) {
    return prisma.itemState.findUnique({
      where: { itemId },
      include: { currentZone: true, item: true },
    });
  },

  async create(data: {
    name: string;
    priority: ItemPriority;
    householdId: string;
    defaultZoneId?: string;
    tag?: { epc: string };
  }) {
    return prisma.item.create({
      data: {
        name: data.name,
        priority: data.priority,
        householdId: data.householdId,
        defaultZoneId: data.defaultZoneId,
        tags: data.tag
          ? {
              create: { epc: data.tag.epc },
            }
          : undefined,
        state: {
          create: {
            status: 'UNKNOWN',
          },
        },
      },
      include: {
        tags: true,
        state: true,
        defaultZone: true,
      },
    });
  },

  async update(id: string, data: { name?: string; priority?: ItemPriority; defaultZoneId?: string | null }) {
    return prisma.item.update({
      where: { id },
      data,
      include: {
        tags: true,
        state: { include: { currentZone: true } },
        defaultZone: true,
      },
    });
  },
};
