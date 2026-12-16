import { describe, expect, it } from 'vitest';
import { assignDotStates, dotCounts, DotState, sunflowerLayout } from '../../src/components/population/layout';
import { seededPermutation } from '../../src/lib/random';
import { simulate, stateAtTime } from '../../src/model';

const params = {
  population: 1000,
  initialInfectious: 5,
  startingImmunity: 0.3,
  transmissionRate: 0.6,
  recoveryRate: 0.2,
  durationDays: 120,
};

describe('population visualisation logic', () => {
  it('sunflower layout keeps every dot inside the unit disk', () => {
    for (const p of sunflowerLayout(500)) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(1);
  });

  it('dot counts always sum to the number of dots', () => {
    const t = simulate(params);
    const r0 = t.recovered[0]!;
    for (let day = 0; day <= 120; day += 0.5) {
      const c = dotCounts(stateAtTime(t, day), r0, 1000, 500);
      expect(c.immuneAtStart + c.recovered + c.infectious + c.susceptible).toBe(500);
      expect(Math.min(c.immuneAtStart, c.recovered, c.infectious, c.susceptible)).toBeGreaterThanOrEqual(0);
    }
  });

  it('each dot only ever moves forward S → I → R (no flicker while playing)', () => {
    const t = simulate(params);
    const order = seededPermutation(500, 7);
    const r0 = t.recovered[0]!;
    let prev = assignDotStates(order, dotCounts(stateAtTime(t, 0), r0, 1000, 500));
    const rank = (s: number) => (s === DotState.ImmuneAtStart ? 3 : s);
    for (let day = 0.25; day <= 120; day += 0.25) {
      const next = assignDotStates(order, dotCounts(stateAtTime(t, day), r0, 1000, 500));
      for (let d = 0; d < 500; d++) expect(rank(next[d]!)).toBeGreaterThanOrEqual(rank(prev[d]!));
      prev = next;
    }
  });

  it('is deterministic: the same time always gives the same picture', () => {
    const t = simulate(params);
    const order = seededPermutation(500, 7);
    const a = assignDotStates(order, dotCounts(stateAtTime(t, 33.3), t.recovered[0]!, 1000, 500));
    const b = assignDotStates(order, dotCounts(stateAtTime(t, 33.3), t.recovered[0]!, 1000, 500));
    expect(Array.from(a)).toEqual(Array.from(b));
  });
});
