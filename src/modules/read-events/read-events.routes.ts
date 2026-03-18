import type { FastifyInstance } from 'fastify';
import { readEventsService } from './read-events.service.js';
import { createReadEventSchema } from './read-events.schema.js';
import { AppError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';

export async function readEventsRoutes(app: FastifyInstance): Promise<void> {
  app.post('/read-events', async (request, reply) => {
    const parsed = createReadEventSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const result = await readEventsService.ingest(parsed.data);
      return reply.status(201).send(result);
    } catch (err) {
      if (err instanceof AppError) {
        logger.warn({ err, epc: parsed.data.epc }, 'Read event processing error');
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });
}
