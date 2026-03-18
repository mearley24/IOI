import { readEventsRepository } from './read-events.repository.js';
import { movementsService } from '../movements/movements.service.js';
import { alertsService } from '../alerts/alerts.service.js';
import { TagNotFoundError, ReaderNotFoundError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import type { CreateReadEventInput } from './read-events.schema.js';

export const readEventsService = {
  async ingest(input: CreateReadEventInput) {
    logger.info({ epc: input.epc, readerId: input.readerId }, 'Processing raw read event');

    // Step 1: Resolve tag by EPC
    const tag = await readEventsRepository.findTagByEpc(input.epc);
    if (!tag) {
      // Save raw read even if tag unknown
      await readEventsRepository.create({
        readerId: input.readerId,
        tagId: null,
        epc: input.epc,
        antennaPort: input.antennaPort ?? null,
        rssi: input.rssi ?? null,
        phase: input.phase ?? null,
        directionHint: input.directionHint ?? null,
        timestamp: input.timestamp,
      });
      throw new TagNotFoundError(input.epc);
    }

    // Step 2: Resolve reader and its zone
    const reader = await readEventsRepository.findReaderById(input.readerId);
    if (!reader) {
      throw new ReaderNotFoundError(input.readerId);
    }

    // Step 3: Save raw read event
    const rawRead = await readEventsRepository.create({
      readerId: reader.id,
      tagId: tag.id,
      epc: input.epc,
      antennaPort: input.antennaPort ?? null,
      rssi: input.rssi ?? null,
      phase: input.phase ?? null,
      directionHint: input.directionHint ?? null,
      timestamp: input.timestamp,
    });

    logger.debug({ rawReadId: rawRead.id, tagId: tag.id, itemId: tag.item.id }, 'Raw read saved');

    // Step 4: Interpret movement (IOI logic)
    const { movement, updatedState } = await movementsService.interpretAndRecord({
      item: tag.item,
      zone: reader.zone,
      directionHint: input.directionHint ?? null,
      currentState: tag.item.state,
      timestamp: input.timestamp,
    });

    // Step 5: Run alert engine
    await alertsService.evaluate({
      item: tag.item,
      state: updatedState,
      changedFromDefault: updatedState.changedFromDefault,
    });

    logger.info(
      {
        rawReadId: rawRead.id,
        movementId: movement.id,
        itemId: tag.item.id,
        newStatus: updatedState.status,
      },
      'IOI pipeline complete',
    );

    return {
      rawRead,
      movement,
      state: updatedState,
    };
  },
};
