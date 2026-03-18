import type { FastifyInstance } from 'fastify';
import { kitsService } from './kits.service.js';
import { createKitSchema } from './kits.schema.js';
import { AppError } from '../../lib/errors.js';

export async function kitsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/kits', async (_request, reply) => {
    const kits = await kitsService.getAll();
    return reply.send(kits);
  });

  app.post('/kits', async (request, reply) => {
    const parsed = createKitSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const kit = await kitsService.create(parsed.data);
      return reply.status(201).send(kit);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });
}
