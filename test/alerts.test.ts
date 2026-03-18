import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/config/prisma.js', () => ({
  prisma: {
    alertEvent: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    item: {
      findMany: vi.fn(),
    },
    kit: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../src/lib/event-bus.js', () => ({
  eventBus: {
    publishAlert: vi.fn(),
    publishMovement: vi.fn(),
    publishStateUpdate: vi.fn(),
    on: vi.fn(),
    emit: vi.fn(),
    setMaxListeners: vi.fn(),
  },
}));

vi.mock('../src/config/index.js', () => ({
  config: {
    ALERT_DEBOUNCE_MS: 300000,
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
    PORT: 3000,
    HOST: '0.0.0.0',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
  },
}));

import { prisma } from '../src/config/prisma.js';
import { alertsService } from '../src/modules/alerts/alerts.service.js';
import { eventBus } from '../src/lib/event-bus.js';

const mockPrisma = vi.mocked(prisma);
const mockEventBus = vi.mocked(eventBus);

describe('Alerts Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fires CRITICAL alert when essential item goes OUT', async () => {
    // No recent alert (not debounced)
    mockPrisma.alertEvent.findFirst.mockResolvedValue(null);

    // Other essentials still at home
    mockPrisma.item.findMany.mockResolvedValue([
      {
        id: 'item-2',
        name: 'Keys',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-mudroom',
        createdAt: new Date(),
        updatedAt: new Date(),
        state: { id: 'state-2', itemId: 'item-2', status: 'HOME', currentZoneId: 'zone-mudroom', changedFromDefault: false, lastSeenAt: new Date(), updatedAt: new Date() },
      },
    ] as never);

    const mockAlert = {
      id: 'alert-1',
      itemId: 'item-1',
      severity: 'CRITICAL',
      type: 'missing_essential',
      message: 'Essential item "Wallet" has left home while other essentials remain: Keys',
      metadata: {},
      createdAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
    };
    mockPrisma.alertEvent.create.mockResolvedValue(mockAlert as never);

    // No kits for this item
    mockPrisma.kit.findMany.mockResolvedValue([]);

    await alertsService.evaluate({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      state: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'OUT',
        currentZoneId: null,
        changedFromDefault: false,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      changedFromDefault: false,
    });

    expect(mockPrisma.alertEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          severity: 'CRITICAL',
          type: 'missing_essential',
        }),
      }),
    );
    expect(mockEventBus.publishAlert).toHaveBeenCalled();
  });

  it('debounces duplicate alerts within time window', async () => {
    // Recent alert exists (debounced)
    mockPrisma.alertEvent.findFirst.mockResolvedValue({
      id: 'alert-old',
      itemId: 'item-1',
      type: 'missing_essential',
      createdAt: new Date(),
    } as never);

    mockPrisma.item.findMany.mockResolvedValue([]);
    mockPrisma.kit.findMany.mockResolvedValue([]);

    await alertsService.evaluate({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      state: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'OUT',
        currentZoneId: null,
        changedFromDefault: false,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      changedFromDefault: false,
    });

    // Should NOT create a new alert because of debounce
    expect(mockPrisma.alertEvent.create).not.toHaveBeenCalled();
  });

  it('fires misplaced alert when changedFromDefault is true', async () => {
    mockPrisma.alertEvent.findFirst.mockResolvedValue(null);

    const mockAlert = {
      id: 'alert-2',
      itemId: 'item-1',
      severity: 'WARNING',
      type: 'misplaced',
      message: 'Item "Wallet" is not in its default zone',
      metadata: {},
      createdAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
    };
    mockPrisma.alertEvent.create.mockResolvedValue(mockAlert as never);

    await alertsService.evaluate({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      state: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'HOME',
        currentZoneId: 'zone-backpack',
        changedFromDefault: true,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      changedFromDefault: true,
    });

    expect(mockPrisma.alertEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'misplaced',
        }),
      }),
    );
  });
});
