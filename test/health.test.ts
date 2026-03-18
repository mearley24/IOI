import { describe, it, expect } from 'vitest';
import { buildApp } from '../src/server.js';

describe('Health endpoint', () => {
  it('GET /api/v1/health returns ok', async () => {
    const app = await buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
    expect(body.version).toBe('1.0.0');
    expect(body.timestamp).toBeDefined();

    await app.close();
  });

  it('POST /api/v1/webhooks/test echoes back', async () => {
    const app = await buildApp();

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/test',
      payload: { test: true },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.received).toBe(true);

    await app.close();
  });
});
