import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createReadEventSchema } from '../src/modules/read-events/read-events.schema.js';

describe('Read Events', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Schema validation', () => {
    it('validates a correct read event payload', () => {
      const payload = {
        readerId: 'front-door-reader-1',
        epc: '300833B2DDD9014000000001',
        antennaPort: 1,
        rssi: -47,
        phase: 182.4,
        directionHint: 'out',
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.readerId).toBe('front-door-reader-1');
        expect(result.data.epc).toBe('300833B2DDD9014000000001');
        expect(result.data.directionHint).toBe('out');
        expect(result.data.timestamp).toBeInstanceOf(Date);
      }
    });

    it('rejects payload with missing readerId', () => {
      const payload = {
        epc: '300833B2DDD9014000000001',
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it('rejects payload with missing epc', () => {
      const payload = {
        readerId: 'reader-1',
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it('rejects payload with invalid directionHint', () => {
      const payload = {
        readerId: 'reader-1',
        epc: '300833B2DDD9014000000001',
        directionHint: 'sideways',
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it('accepts payload with null directionHint', () => {
      const payload = {
        readerId: 'reader-1',
        epc: '300833B2DDD9014000000001',
        directionHint: null,
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('accepts payload without optional fields', () => {
      const payload = {
        readerId: 'reader-1',
        epc: '300833B2DDD9014000000001',
        timestamp: '2026-03-18T15:30:00.000Z',
      };

      const result = createReadEventSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });
  });
});
