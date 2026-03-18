import type { FastifyInstance } from 'fastify';
import { zonesService } from './zones.service.js';
import { createZoneSchema } from './zones.schema.js';
import { AppError } from '../../lib/errors.js';

export async function zonesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/zones', async (_request, reply) => {
    const zones = await zonesService.getAll();
    return reply.send(zones);
  });

  app.post('/zones', async (request, reply) => {
    const parsed = createZoneSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const zone = await zonesService.create(parsed.data);
      return reply.status(201).send(zone);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });
}
