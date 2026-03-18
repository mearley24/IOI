import type { WebSocket } from 'ws';
import { logger } from '../../lib/logger.js';
import { eventBus } from '../../lib/event-bus.js';
import type { BusEvent } from '../../lib/event-bus.js';

type EventType = 'state_update' | 'movement' | 'alert';

interface ConnectedClient {
  ws: WebSocket;
  subscriptions: Set<EventType>;
  id: string;
}

class WebSocketManager {
  private clients: Map<string, ConnectedClient> = new Map();
  private clientCounter = 0;
  private initialized = false;

  initialize(): void {
    if (this.initialized) return;

    eventBus.on('state_update', (event: BusEvent) => {
      this.broadcast('state_update', event);
    });

    eventBus.on('movement', (event: BusEvent) => {
      this.broadcast('movement', event);
    });

    eventBus.on('alert', (event: BusEvent) => {
      this.broadcast('alert', event);
    });

    this.initialized = true;
    logger.info('WebSocket manager initialized and listening for events');
  }

  addClient(ws: WebSocket): string {
    this.clientCounter++;
    const id = `client_${this.clientCounter}`;
    const client: ConnectedClient = {
      ws,
      subscriptions: new Set(['state_update', 'movement', 'alert']),
      id,
    };
    this.clients.set(id, client);

    ws.on('message', (data) => {
      this.handleMessage(id, data.toString());
    });

    ws.on('close', () => {
      this.clients.delete(id);
      logger.debug({ clientId: id }, 'WebSocket client disconnected');
    });

    ws.on('error', (err) => {
      logger.error({ clientId: id, err }, 'WebSocket client error');
      this.clients.delete(id);
    });

    this.sendToClient(client, {
      type: 'connected',
      clientId: id,
      subscriptions: Array.from(client.subscriptions),
    });

    logger.info({ clientId: id, totalClients: this.clients.size }, 'WebSocket client connected');
    return id;
  }

  private handleMessage(clientId: string, raw: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    try {
      const message = JSON.parse(raw) as { action?: string; events?: EventType[] };

      if (message.action === 'subscribe' && Array.isArray(message.events)) {
        for (const event of message.events) {
          if (['state_update', 'movement', 'alert'].includes(event)) {
            client.subscriptions.add(event);
          }
        }
        this.sendToClient(client, {
          type: 'subscribed',
          subscriptions: Array.from(client.subscriptions),
        });
      } else if (message.action === 'unsubscribe' && Array.isArray(message.events)) {
        for (const event of message.events) {
          client.subscriptions.delete(event);
        }
        this.sendToClient(client, {
          type: 'unsubscribed',
          subscriptions: Array.from(client.subscriptions),
        });
      } else if (message.action === 'ping') {
        this.sendToClient(client, { type: 'pong' });
      }
    } catch {
      logger.warn({ clientId }, 'Invalid WebSocket message received');
    }
  }

  private broadcast(eventType: EventType, event: BusEvent): void {
    let sent = 0;
    for (const client of this.clients.values()) {
      if (client.subscriptions.has(eventType) && client.ws.readyState === 1) {
        this.sendToClient(client, event);
        sent++;
      }
    }
    logger.debug({ eventType, clientsSent: sent }, 'WebSocket broadcast');
  }

  private sendToClient(client: ConnectedClient, data: unknown): void {
    try {
      client.ws.send(JSON.stringify(data));
    } catch (err) {
      logger.error({ clientId: client.id, err }, 'Failed to send WebSocket message');
    }
  }

  getStatus(): { connectedClients: number; clients: Array<{ id: string; subscriptions: string[] }> } {
    const clients = Array.from(this.clients.values()).map((c) => ({
      id: c.id,
      subscriptions: Array.from(c.subscriptions),
    }));
    return { connectedClients: this.clients.size, clients };
  }
}

export const wsManager = new WebSocketManager();
