import type { FastifyInstance } from 'fastify';
import { alertsService } from './alerts.service.js';
import { alertsQuerySchema } from './alerts.schema.js';

export async function alertsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/alerts', async (request, reply) => {
    const parsed = alertsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    const alerts = await alertsService.getAll(parsed.data);
    return reply.send(alerts);
  });
}
