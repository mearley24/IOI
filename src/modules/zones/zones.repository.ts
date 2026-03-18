import type { Zone, ZoneType } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const zonesRepository = {
  async findAll(): Promise<Zone[]> {
    return prisma.zone.findMany({
      include: { readers: true },
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: string): Promise<Zone | null> {
    return prisma.zone.findUnique({
      where: { id },
      include: { readers: true },
    });
  },

  async create(data: { name: string; type: ZoneType; householdId: string }): Promise<Zone> {
    return prisma.zone.create({
      data,
      include: { readers: true },
    });
  },
};
