import { kitsRepository } from './kits.repository.js';
import { NotFoundError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import type { CreateKitInput } from './kits.schema.js';

export const kitsService = {
  async getAll() {
    logger.debug('Fetching all kits');
    return kitsRepository.findAll();
  },

  async getById(id: string) {
    const kit = await kitsRepository.findById(id);
    if (!kit) {
      throw new NotFoundError('Kit', id);
    }
    return kit;
  },

  async create(input: CreateKitInput) {
    logger.info({ input }, 'Creating kit');
    return kitsRepository.create(input);
  },

  async getKitsByItemId(itemId: string) {
    return kitsRepository.findKitsByItemId(itemId);
  },
};
