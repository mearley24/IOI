import { EventEmitter } from 'node:events';
import type { MovementEvent, ItemState, AlertEvent } from '@prisma/client';
import { logger } from './logger.js';

export interface StateUpdateEvent {
  type: 'state_update';
  data: ItemState;
}

export interface MovementBusEvent {
  type: 'movement';
  data: MovementEvent;
}

export interface AlertBusEvent {
  type: 'alert';
  data: AlertEvent;
}

export type BusEvent = StateUpdateEvent | MovementBusEvent | AlertBusEvent;

class IOIEventBus extends EventEmitter {
  emit(event: string, ...args: unknown[]): boolean {
    logger.debug({ event, argCount: args.length }, 'Event bus emit');
    return super.emit(event, ...args);
  }

  publishStateUpdate(state: ItemState): void {
    const evt: StateUpdateEvent = { type: 'state_update', data: state };
    this.emit('state_update', evt);
  }

  publishMovement(movement: MovementEvent): void {
    const evt: MovementBusEvent = { type: 'movement', data: movement };
    this.emit('movement', evt);
  }

  publishAlert(alert: AlertEvent): void {
    const evt: AlertBusEvent = { type: 'alert', data: alert };
    this.emit('alert', evt);
  }
}

export const eventBus = new IOIEventBus();
eventBus.setMaxListeners(50);
