import type { Zone } from '@prisma/client';
import { zonesRepository } from './zones.repository.js';
import { NotFoundError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import type { CreateZoneInput } from './zones.schema.js';

export const zonesService = {
  async getAll(): Promise<Zone[]> {
    logger.debug('Fetching all zones');
    return zonesRepository.findAll();
  },

  async getById(id: string): Promise<Zone> {
    const zone = await zonesRepository.findById(id);
    if (!zone) {
      throw new NotFoundError('Zone', id);
    }
    return zone;
  },

  async create(input: CreateZoneInput): Promise<Zone> {
    logger.info({ input }, 'Creating zone');
    return zonesRepository.create(input);
  },
};
