import type { AlertSeverity, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const alertsRepository = {
  async findAll(filters: { limit: number; itemId?: string; severity?: AlertSeverity }) {
    return prisma.alertEvent.findMany({
      where: {
        ...(filters.itemId ? { itemId: filters.itemId } : {}),
        ...(filters.severity ? { severity: filters.severity } : {}),
      },
      include: { item: true },
      orderBy: { createdAt: 'desc' },
      take: filters.limit,
    });
  },

  async create(data: {
    itemId: string;
    severity: AlertSeverity;
    type: string;
    message: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.alertEvent.create({
      data: {
        itemId: data.itemId,
        severity: data.severity,
        type: data.type,
        message: data.message,
        metadata: data.metadata ?? undefined,
      },
      include: { item: true },
    });
  },

  async findRecentByItemAndType(itemId: string, type: string, sinceMs: number) {
    const since = new Date(Date.now() - sinceMs);
    return prisma.alertEvent.findFirst({
      where: {
        itemId,
        type,
        createdAt: { gte: since },
      },
      orderBy: { createdAt: 'desc' },
    });
  },
};
