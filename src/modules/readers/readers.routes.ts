import type { FastifyInstance } from 'fastify';
import { readersService } from './readers.service.js';
import { createReaderSchema } from './readers.schema.js';
import { AppError } from '../../lib/errors.js';

export async function readersRoutes(app: FastifyInstance): Promise<void> {
  app.get('/readers', async (_request, reply) => {
    const readers = await readersService.getAll();
    return reply.send(readers);
  });

  app.post('/readers', async (request, reply) => {
    const parsed = createReaderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const reader = await readersService.create(parsed.data);
      return reply.status(201).send(reader);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });
}
