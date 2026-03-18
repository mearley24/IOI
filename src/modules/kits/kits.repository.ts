import { prisma } from '../../config/prisma.js';

export const kitsRepository = {
  async findAll() {
    return prisma.kit.findMany({
      include: {
        kitItems: {
          include: {
            item: {
              include: {
                state: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: string) {
    return prisma.kit.findUnique({
      where: { id },
      include: {
        kitItems: {
          include: {
            item: {
              include: {
                state: true,
                tags: true,
              },
            },
          },
        },
      },
    });
  },

  async create(data: { name: string; householdId: string; itemIds?: string[] }) {
    return prisma.kit.create({
      data: {
        name: data.name,
        householdId: data.householdId,
        kitItems: data.itemIds
          ? {
              create: data.itemIds.map((itemId) => ({ itemId })),
            }
          : undefined,
      },
      include: {
        kitItems: {
          include: {
            item: {
              include: { state: true },
            },
          },
        },
      },
    });
  },

  async findKitsByItemId(itemId: string) {
    return prisma.kit.findMany({
      where: {
        kitItems: {
          some: { itemId },
        },
      },
      include: {
        kitItems: {
          include: {
            item: {
              include: { state: true },
            },
          },
        },
      },
    });
  },
};
