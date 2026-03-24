import path from 'node:path';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import sensible from '@fastify/sensible';
import fastifyStatic from '@fastify/static';
import { config } from './config/index.js';
import { logger } from './lib/logger.js';
import { itemsRoutes } from './modules/items/items.routes.js';
import { zonesRoutes } from './modules/zones/zones.routes.js';
import { readersRoutes } from './modules/readers/readers.routes.js';
import { kitsRoutes } from './modules/kits/kits.routes.js';
import { readEventsRoutes } from './modules/read-events/read-events.routes.js';
import { alertsRoutes } from './modules/alerts/alerts.routes.js';
import { wsRoutes } from './modules/ws/ws.routes.js';
import { wsManager } from './modules/ws/ws.manager.js';
import { AppError } from './lib/errors.js';

export async function buildApp() {
  const app = Fastify({
    logger: false,
  });

  // Register plugins
  await app.register(cors, { origin: true });
  await app.register(sensible);
  await app.register(websocket);

  // Serve dashboard static files
  await app.register(fastifyStatic, {
    root: path.join(process.cwd(), 'dashboard'),
    prefix: '/dashboard/',
    decorateReply: false,
  });

  // Health endpoint
  app.get('/api/v1/health', async (_request, reply) => {
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: config.NODE_ENV,
      version: '1.0.0',
      dashboard: '/dashboard/',
    });
  });

  // Webhook test endpoint
  app.post('/api/v1/webhooks/test', async (request, reply) => {
    logger.info({ body: request.body }, 'Webhook test received');
    return reply.send({ received: true, timestamp: new Date().toISOString() });
  });

  // Register module routes
  await app.register(itemsRoutes, { prefix: '/api/v1' });
  await app.register(zonesRoutes, { prefix: '/api/v1' });
  await app.register(readersRoutes, { prefix: '/api/v1' });
  await app.register(kitsRoutes, { prefix: '/api/v1' });
  await app.register(readEventsRoutes, { prefix: '/api/v1' });
  await app.register(alertsRoutes, { prefix: '/api/v1' });
  await app.register(wsRoutes, { prefix: '/api/v1' });

  // Initialize WebSocket manager
  wsManager.initialize();

  // Global error handler
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error }, 'Application error');
      return reply.status(error.statusCode).send({
        error: error.message,
        code: error.code,
      });
    }

    logger.error({ err: error }, 'Unhandled error');
    return reply.status(500).send({
      error: 'Internal Server Error',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}
