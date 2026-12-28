import { describe, expect, it } from 'vitest';
import { moonAge, moonLight } from './moonPhase';

describe('moon phase', () => {
  it('is dark at the new moon and bright at the full moon', () => {
    expect(moonLight(0, 0, moonAge('2026-12-09'))).toBe(0);
    expect(moonLight(0.8, 0, moonAge('2026-12-24'))).toBe(1);
  });
  it('lights the right side while growing and the left side while shrinking', () => {
    const growing = moonAge('2026-12-16');
    const shrinking = moonAge('2026-12-31');
    expect(moonLight(0.7, 0, growing)).toBeGreaterThan(moonLight(-0.7, 0, growing));
    expect(moonLight(-0.7, 0, shrinking)).toBeGreaterThan(moonLight(0.7, 0, shrinking));
  });
  it('keeps working before the reference new moon', () => {
    expect(moonAge('2020-01-01')).toBeGreaterThanOrEqual(0);
    expect(moonAge('2020-01-01')).toBeLessThan(1);
  });
});
