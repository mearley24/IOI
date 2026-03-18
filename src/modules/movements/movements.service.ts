import type { Item, Zone, ItemState, MovementEvent, MovementType, ItemStatus } from '@prisma/client';
import { movementsRepository } from './movements.repository.js';
import { logger } from '../../lib/logger.js';
import { eventBus } from '../../lib/event-bus.js';

interface MovementInput {
  item: Item & { defaultZoneId: string | null };
  zone: Zone;
  directionHint: string | null;
  currentState: ItemState | null;
  timestamp: Date;
}

interface MovementResult {
  movement: MovementEvent;
  updatedState: ItemState;
}

export const movementsService = {
  async interpretAndRecord(input: MovementInput): Promise<MovementResult> {
    const { item, zone, directionHint, currentState, timestamp } = input;

    const isDoorway = zone.type === 'DOORWAY';
    const previousZoneId = currentState?.currentZoneId ?? null;
    const previousStatus = currentState?.status ?? 'UNKNOWN';

    let movementType: MovementType;
    let newStatus: ItemStatus;
    let toZoneId: string | null = zone.id;
    let fromZoneId: string | null = previousZoneId;
    let changedFromDefault = false;

    if (isDoorway) {
      if (directionHint === 'out') {
        movementType = 'LEFT_HOME';
        newStatus = 'OUT';
        toZoneId = null;
        fromZoneId = previousZoneId;
        logger.info({ itemId: item.id, itemName: item.name }, 'Item left home');
      } else {
        movementType = 'RETURNED_HOME';
        newStatus = 'HOME';
        toZoneId = item.defaultZoneId ?? zone.id;
        fromZoneId = null;
        changedFromDefault = false;
        logger.info({ itemId: item.id, itemName: item.name }, 'Item returned home');
      }
    } else {
      if (previousStatus === 'OUT') {
        movementType = 'RETURNED_HOME';
        newStatus = 'HOME';
        logger.info({ itemId: item.id, zone: zone.name }, 'Item detected in zone after being out');
      } else if (previousZoneId && previousZoneId !== zone.id) {
        movementType = 'MOVED_ZONE';
        newStatus = 'HOME';
        logger.info(
          { itemId: item.id, from: previousZoneId, to: zone.id },
          'Item moved between zones',
        );
      } else if (!previousZoneId) {
        movementType = 'ENTERED_ZONE';
        newStatus = 'HOME';
        logger.info({ itemId: item.id, zone: zone.name }, 'Item entered zone');
      } else {
        movementType = 'ENTERED_ZONE';
        newStatus = 'HOME';
      }

      changedFromDefault =
        item.defaultZoneId !== null && item.defaultZoneId !== zone.id;
    }

    const movement = await movementsRepository.create({
      itemId: item.id,
      type: movementType,
      fromZoneId,
      toZoneId,
      timestamp,
    });

    const updatedState = await movementsRepository.updateItemState(item.id, {
      status: newStatus,
      currentZoneId: toZoneId,
      changedFromDefault,
      lastSeenAt: timestamp,
    });

    eventBus.publishMovement(movement);
    eventBus.publishStateUpdate(updatedState);

    logger.info(
      {
        itemId: item.id,
        movementType,
        newStatus,
        changedFromDefault,
      },
      'Movement processed',
    );

    return { movement, updatedState };
  },
};
