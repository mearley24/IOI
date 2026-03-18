import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Prisma before importing modules
vi.mock('../src/config/prisma.js', () => ({
  prisma: {
    movementEvent: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    itemState: {
      upsert: vi.fn(),
    },
  },
}));

vi.mock('../src/lib/event-bus.js', () => ({
  eventBus: {
    publishMovement: vi.fn(),
    publishStateUpdate: vi.fn(),
    publishAlert: vi.fn(),
    on: vi.fn(),
    emit: vi.fn(),
    setMaxListeners: vi.fn(),
  },
}));

import { prisma } from '../src/config/prisma.js';
import { movementsService } from '../src/modules/movements/movements.service.js';

const mockPrisma = vi.mocked(prisma);

describe('Movements Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('interprets doorway OUT as LEFT_HOME', async () => {
    const mockMovement = {
      id: 'mov-1',
      itemId: 'item-1',
      type: 'LEFT_HOME',
      fromZoneId: 'zone-pants',
      toZoneId: null,
      timestamp: new Date(),
      createdAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
      fromZone: { id: 'zone-pants', name: 'Pants' },
      toZone: null,
    };

    const mockState = {
      id: 'state-1',
      itemId: 'item-1',
      status: 'OUT',
      currentZoneId: null,
      changedFromDefault: false,
      lastSeenAt: new Date(),
      updatedAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
      currentZone: null,
    };

    mockPrisma.movementEvent.create.mockResolvedValue(mockMovement as never);
    mockPrisma.itemState.upsert.mockResolvedValue(mockState as never);

    const result = await movementsService.interpretAndRecord({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      zone: {
        id: 'zone-door',
        name: 'Front Door',
        type: 'DOORWAY',
        householdId: 'hh-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      directionHint: 'out',
      currentState: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'HOME',
        currentZoneId: 'zone-pants',
        changedFromDefault: false,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      timestamp: new Date(),
    });

    expect(result.movement).toBeDefined();
    expect(mockPrisma.movementEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'LEFT_HOME',
          toZoneId: null,
        }),
      }),
    );
    expect(mockPrisma.itemState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          status: 'OUT',
        }),
      }),
    );
  });

  it('interprets doorway IN as RETURNED_HOME', async () => {
    const mockMovement = {
      id: 'mov-2',
      itemId: 'item-1',
      type: 'RETURNED_HOME',
      fromZoneId: null,
      toZoneId: 'zone-pants',
      timestamp: new Date(),
      createdAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
      fromZone: null,
      toZone: { id: 'zone-pants', name: 'Pants' },
    };

    const mockState = {
      id: 'state-1',
      itemId: 'item-1',
      status: 'HOME',
      currentZoneId: 'zone-pants',
      changedFromDefault: false,
      lastSeenAt: new Date(),
      updatedAt: new Date(),
      item: { id: 'item-1', name: 'Wallet' },
      currentZone: { id: 'zone-pants', name: 'Pants' },
    };

    mockPrisma.movementEvent.create.mockResolvedValue(mockMovement as never);
    mockPrisma.itemState.upsert.mockResolvedValue(mockState as never);

    const result = await movementsService.interpretAndRecord({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      zone: {
        id: 'zone-door',
        name: 'Front Door',
        type: 'DOORWAY',
        householdId: 'hh-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      directionHint: 'in',
      currentState: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'OUT',
        currentZoneId: null,
        changedFromDefault: false,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      timestamp: new Date(),
    });

    expect(result.movement).toBeDefined();
    expect(mockPrisma.movementEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'RETURNED_HOME',
        }),
      }),
    );
    expect(mockPrisma.itemState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          status: 'HOME',
          changedFromDefault: false,
        }),
      }),
    );
  });

  it('detects zone change with changedFromDefault', async () => {
    const mockMovement = {
      id: 'mov-3',
      itemId: 'item-1',
      type: 'MOVED_ZONE',
      fromZoneId: 'zone-pants',
      toZoneId: 'zone-backpack',
      timestamp: new Date(),
      createdAt: new Date(),
    };

    const mockState = {
      id: 'state-1',
      itemId: 'item-1',
      status: 'HOME',
      currentZoneId: 'zone-backpack',
      changedFromDefault: true,
      lastSeenAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.movementEvent.create.mockResolvedValue(mockMovement as never);
    mockPrisma.itemState.upsert.mockResolvedValue(mockState as never);

    await movementsService.interpretAndRecord({
      item: {
        id: 'item-1',
        name: 'Wallet',
        priority: 'ESSENTIAL',
        householdId: 'hh-1',
        defaultZoneId: 'zone-pants',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      zone: {
        id: 'zone-backpack',
        name: 'Backpack',
        type: 'PERSONAL',
        householdId: 'hh-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      directionHint: null,
      currentState: {
        id: 'state-1',
        itemId: 'item-1',
        status: 'HOME',
        currentZoneId: 'zone-pants',
        changedFromDefault: false,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      },
      timestamp: new Date(),
    });

    expect(mockPrisma.movementEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'MOVED_ZONE',
        }),
      }),
    );
    expect(mockPrisma.itemState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          changedFromDefault: true,
        }),
      }),
    );
  });
});
