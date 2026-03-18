import { prisma } from '../../config/prisma.js';

export const readEventsRepository = {
  async create(data: {
    readerId: string;
    tagId: string | null;
    epc: string;
    antennaPort: number | null;
    rssi: number | null;
    phase: number | null;
    directionHint: string | null;
    timestamp: Date;
  }) {
    return prisma.rawReadEvent.create({
      data: {
        readerId: data.readerId,
        tagId: data.tagId,
        epc: data.epc,
        antennaPort: data.antennaPort,
        rssi: data.rssi,
        phase: data.phase,
        directionHint: data.directionHint,
        timestamp: data.timestamp,
      },
    });
  },

  async findTagByEpc(epc: string) {
    return prisma.tag.findUnique({
      where: { epc },
      include: {
        item: {
          include: {
            state: true,
            defaultZone: true,
          },
        },
      },
    });
  },

  async findReaderById(readerId: string) {
    return prisma.reader.findUnique({
      where: { id: readerId },
      include: { zone: true },
    });
  },
};
