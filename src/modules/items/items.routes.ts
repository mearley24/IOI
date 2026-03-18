import type { FastifyInstance } from 'fastify';
import { itemsService } from './items.service.js';
import { createItemSchema, updateItemSchema, itemParamsSchema } from './items.schema.js';
import { AppError } from '../../lib/errors.js';

export async function itemsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/items', async (_request, reply) => {
    const items = await itemsService.getAll();
    return reply.send(items);
  });

  app.get('/items/:id', async (request, reply) => {
    const params = itemParamsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.status(400).send({ error: 'Invalid params', details: params.error.format() });
    }
    try {
      const item = await itemsService.getById(params.data.id);
      return reply.send(item);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });

  app.get('/items/:id/state', async (request, reply) => {
    const params = itemParamsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.status(400).send({ error: 'Invalid params', details: params.error.format() });
    }
    try {
      const state = await itemsService.getState(params.data.id);
      return reply.send(state);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });

  app.post('/items', async (request, reply) => {
    const parsed = createItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const item = await itemsService.create(parsed.data);
      return reply.status(201).send(item);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });

  app.patch('/items/:id', async (request, reply) => {
    const params = itemParamsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.status(400).send({ error: 'Invalid params', details: params.error.format() });
    }
    const parsed = updateItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', details: parsed.error.format() });
    }
    try {
      const item = await itemsService.update(params.data.id, parsed.data);
      return reply.send(item);
    } catch (err) {
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: err.message, code: err.code });
      }
      throw err;
    }
  });
}
