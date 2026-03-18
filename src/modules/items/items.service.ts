import { itemsRepository } from './items.repository.js';
import { NotFoundError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import type { CreateItemInput, UpdateItemInput } from './items.schema.js';

export const itemsService = {
  async getAll() {
    logger.debug('Fetching all items');
    return itemsRepository.findAll();
  },

  async getById(id: string) {
    const item = await itemsRepository.findById(id);
    if (!item) {
      throw new NotFoundError('Item', id);
    }
    return item;
  },

  async getState(itemId: string) {
    const state = await itemsRepository.findStateByItemId(itemId);
    if (!state) {
      throw new NotFoundError('ItemState', itemId);
    }
    return state;
  },

  async create(input: CreateItemInput) {
    logger.info({ input }, 'Creating item');
    return itemsRepository.create({
      name: input.name,
      priority: input.priority ?? 'NORMAL',
      householdId: input.householdId,
      defaultZoneId: input.defaultZoneId,
      tag: input.tag,
    });
  },

  async update(id: string, input: UpdateItemInput) {
    const existing = await itemsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Item', id);
    }
    logger.info({ id, input }, 'Updating item');
    return itemsRepository.update(id, input);
  },
};
