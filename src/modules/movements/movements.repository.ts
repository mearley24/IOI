import type { MovementType } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const movementsRepository = {
  async create(data: {
    itemId: string;
    type: MovementType;
    fromZoneId: string | null;
    toZoneId: string | null;
    timestamp: Date;
  }) {
    return prisma.movementEvent.create({
      data: {
        itemId: data.itemId,
        type: data.type,
        fromZoneId: data.fromZoneId,
        toZoneId: data.toZoneId,
        timestamp: data.timestamp,
      },
      include: {
        item: true,
        fromZone: true,
        toZone: true,
      },
    });
  },

  async findByItemId(itemId: string, limit = 50) {
    return prisma.movementEvent.findMany({
      where: { itemId },
      include: { fromZone: true, toZone: true },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  },

  async updateItemState(
    itemId: string,
    data: {
      status: 'HOME' | 'OUT' | 'MISPLACED' | 'UNKNOWN';
      currentZoneId: string | null;
      changedFromDefault: boolean;
      lastSeenAt: Date;
    },
  ) {
    return prisma.itemState.upsert({
      where: { itemId },
      update: {
        status: data.status,
        currentZoneId: data.currentZoneId,
        changedFromDefault: data.changedFromDefault,
        lastSeenAt: data.lastSeenAt,
      },
      create: {
        itemId,
        status: data.status,
        currentZoneId: data.currentZoneId,
        changedFromDefault: data.changedFromDefault,
        lastSeenAt: data.lastSeenAt,
      },
      include: {
        item: true,
        currentZone: true,
      },
    });
  },
};
