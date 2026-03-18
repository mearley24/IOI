import type { ItemState, Item, AlertSeverity, Prisma } from '@prisma/client';
import { alertsRepository } from './alerts.repository.js';
import { kitsRepository } from '../kits/kits.repository.js';
import { logger } from '../../lib/logger.js';
import { eventBus } from '../../lib/event-bus.js';
import { config } from '../../config/index.js';
import { prisma } from '../../config/prisma.js';

interface AlertEvalInput {
  item: Item;
  state: ItemState;
  changedFromDefault: boolean;
}

export const alertsService = {
  async getAll(filters: { limit: number; itemId?: string; severity?: AlertSeverity }) {
    return alertsRepository.findAll(filters);
  },

  async evaluate(input: AlertEvalInput): Promise<void> {
    const { item, state, changedFromDefault } = input;
    const debounceMs = config.ALERT_DEBOUNCE_MS;

    logger.debug(
      { itemId: item.id, status: state.status, changedFromDefault },
      'Evaluating alerts',
    );

    if (state.status === 'OUT' && item.priority === 'ESSENTIAL') {
      await this.checkMissingEssentials(item, debounceMs);
    }

    if (state.status === 'OUT' && (item.priority === 'HIGH' || item.priority === 'ESSENTIAL')) {
      await this.checkIncompleteKits(item, debounceMs);
    }

    if (changedFromDefault && state.status === 'HOME') {
      await this.alertMisplaced(item, debounceMs);
    }

    if (state.status === 'HOME' && !changedFromDefault) {
      await this.alertReturned(item, debounceMs);
    }
  },

  async checkMissingEssentials(item: Item, debounceMs: number): Promise<void> {
    const recent = await alertsRepository.findRecentByItemAndType(
      item.id,
      'missing_essential',
      debounceMs,
    );
    if (recent) {
      logger.debug({ itemId: item.id }, 'Debounced missing_essential alert');
      return;
    }

    const otherEssentials = await prisma.item.findMany({
      where: {
        householdId: item.householdId,
        priority: 'ESSENTIAL',
        id: { not: item.id },
      },
      include: { state: true },
    });

    const essentialsStillHome = otherEssentials.filter(
      (i) => i.state && i.state.status === 'HOME',
    );

    if (essentialsStillHome.length > 0) {
      const alert = await alertsRepository.create({
        itemId: item.id,
        severity: 'CRITICAL',
        type: 'missing_essential',
        message: `Essential item "${item.name}" has left home while other essentials remain: ${essentialsStillHome.map((i) => i.name).join(', ')}`,
        metadata: JSON.parse(JSON.stringify({
          essentialsStillHome: essentialsStillHome.map((i) => ({
            id: i.id,
            name: i.name,
          })),
        })) as Prisma.InputJsonValue,
      });

      eventBus.publishAlert(alert);
      logger.warn({ alert: alert.id, itemId: item.id }, 'Missing essential alert fired');
    }
  },

  async checkIncompleteKits(item: Item, debounceMs: number): Promise<void> {
    const kits = await kitsRepository.findKitsByItemId(item.id);

    for (const kit of kits) {
      const missingItems = kit.kitItems.filter(
        (ki) => ki.item.state && ki.item.state.status !== 'OUT' && ki.itemId !== item.id,
      );

      if (missingItems.length > 0) {
        const alertType = `incomplete_kit_${kit.id}`;
        const recent = await alertsRepository.findRecentByItemAndType(
          item.id,
          alertType,
          debounceMs,
        );
        if (recent) continue;

        const alert = await alertsRepository.create({
          itemId: item.id,
          severity: 'WARNING',
          type: alertType,
          message: `Kit "${kit.name}" is incomplete. "${item.name}" left but these items remain: ${missingItems.map((ki) => ki.item.name).join(', ')}`,
          metadata: JSON.parse(JSON.stringify({
            kitId: kit.id,
            kitName: kit.name,
            missingFromKit: missingItems.map((ki) => ({
              id: ki.item.id,
              name: ki.item.name,
            })),
          })) as Prisma.InputJsonValue,
        });

        eventBus.publishAlert(alert);
        logger.warn({ alert: alert.id, kitId: kit.id }, 'Incomplete kit alert fired');
      }
    }
  },

  async alertMisplaced(item: Item, debounceMs: number): Promise<void> {
    const recent = await alertsRepository.findRecentByItemAndType(
      item.id,
      'misplaced',
      debounceMs,
    );
    if (recent) {
      logger.debug({ itemId: item.id }, 'Debounced misplaced alert');
      return;
    }

    const severity: AlertSeverity =
      item.priority === 'ESSENTIAL' || item.priority === 'HIGH' ? 'WARNING' : 'INFO';

    const alert = await alertsRepository.create({
      itemId: item.id,
      severity,
      type: 'misplaced',
      message: `Item "${item.name}" is not in its default zone`,
      metadata: { priority: item.priority } as Prisma.InputJsonValue,
    });

    eventBus.publishAlert(alert);
    logger.info({ alert: alert.id, itemId: item.id }, 'Misplaced alert fired');
  },

  async alertReturned(item: Item, debounceMs: number): Promise<void> {
    const recent = await alertsRepository.findRecentByItemAndType(
      item.id,
      'returned',
      debounceMs,
    );
    if (recent) return;

    const alert = await alertsRepository.create({
      itemId: item.id,
      severity: 'INFO',
      type: 'returned',
      message: `Item "${item.name}" has returned home`,
    });

    eventBus.publishAlert(alert);
    logger.info({ alert: alert.id, itemId: item.id }, 'Return alert fired');
  },
};
