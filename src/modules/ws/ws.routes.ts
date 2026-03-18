import type { FastifyInstance } from 'fastify';
import { wsManager } from './ws.manager.js';

export async function wsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/ws', { websocket: true }, (socket, _request) => {
    wsManager.addClient(socket);
  });

  app.get('/ws-status', async (_request, reply) => {
    const status = wsManager.getStatus();
    return reply.send(status);
  });
}
