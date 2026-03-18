import type { Reader } from '@prisma/client';
import { readersRepository } from './readers.repository.js';
import { NotFoundError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import type { CreateReaderInput } from './readers.schema.js';

export const readersService = {
  async getAll(): Promise<Reader[]> {
    logger.debug('Fetching all readers');
    return readersRepository.findAll();
  },

  async getById(id: string): Promise<Reader> {
    const reader = await readersRepository.findById(id);
    if (!reader) {
      throw new NotFoundError('Reader', id);
    }
    return reader;
  },

  async create(input: CreateReaderInput): Promise<Reader> {
    logger.info({ input }, 'Creating reader');
    return readersRepository.create(input);
  },
};
