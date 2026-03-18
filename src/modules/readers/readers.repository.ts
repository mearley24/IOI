import type { Reader, ReaderType } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const readersRepository = {
  async findAll(): Promise<Reader[]> {
    return prisma.reader.findMany({
      include: { zone: true },
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: string): Promise<(Reader & { zone: { id: string; type: string } }) | null> {
    return prisma.reader.findUnique({
      where: { id },
      include: { zone: true },
    });
  },

  async create(data: {
    name: string;
    type: ReaderType;
    zoneId: string;
    householdId: string;
  }): Promise<Reader> {
    return prisma.reader.create({
      data,
      include: { zone: true },
    });
  },
};
