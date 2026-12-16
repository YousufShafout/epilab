import { describe, expect, it } from 'vitest';
import {
  ParameterError,
  analyticalFinalSusceptible,
  analyticalPeakInfectious,
  basicReproductionNumber,
  effectiveReproductionNumber,
  findParameterProblems,
  immunityThreshold,
  initialState,
  PRESETS,
  simulate,
  stateAtTime,
  summarize,
  toParameters,
  type SirParameters,
  type Trajectory,
} from '../../src/model';

const base: SirParameters = {
  population: 1000,
  initialInfectious: 5,
  startingImmunity: 0,
  transmissionRate: 0.5,
  recoveryRate: 0.2,
  durationDays: 160,
};

function everySample(t: Trajectory, fn: (s: number, i: number, r: number, k: number) => void) {
  for (let k = 0; k < t.time.length; k++) fn(t.susceptible[k]!, t.infectious[k]!, t.recovered[k]!, k);
}

describe('population conservation', () => {
  const cases: Array<[string, SirParameters]> = [
    ['default', base],
    ['high immunity', { ...base, startingImmunity: 0.8 }],
    ['very fast spread', { ...base, transmissionRate: 3 }],
    ['many initially infectious', { ...base, initialInfectious: 900 }],
  ];
  it.each(cases)('S + I + R = N at every sample (%s)', (_name, p) => {
    for (const method of ['rk4', 'euler'] as const) {
      const t = simulate(p, { method });
      everySample(t, (s, i, r) => expect(s + i + r).toBeCloseTo(p.population, 9));
    }
  });

  it('is conserved even with a deliberately coarse Euler step', () => {
    const p = { ...base, transmissionRate: 5, recoveryRate: 0.9 };
    const t = simulate(p, { method: 'euler', stepSize: 1, samplesPerDay: 1 });
    everySample(t, (s, i, r) => expect(s + i + r).toBeCloseTo(p.population, 9));
  });
});

describe('non-negative compartments', () => {
  it('never produces negative values, even when the raw Euler update would overshoot', () => {
    // β·h = 5 per step makes the unprojected Euler update drive S below zero.
    const p = { ...base, transmissionRate: 5, recoveryRate: 0.9, initialInfectious: 200 };
    for (const method of ['rk4', 'euler'] as const) {
      const t = simulate(p, { method, stepSize: 1, samplesPerDay: 1 });
      everySample(t, (s, i, r) => {
        expect(s).toBeGreaterThanOrEqual(0);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(r).toBeGreaterThanOrEqual(0);
      });
    }
  });

  it('S never increases and R never decreases', () => {
    const t = simulate(base);
    for (let k = 1; k < t.time.length; k++) {
      expect(t.susceptible[k]!).toBeLessThanOrEqual(t.susceptible[k - 1]! + 1e-12);
      expect(t.recovered[k]!).toBeGreaterThanOrEqual(t.recovered[k - 1]! - 1e-12);
    }
  });
});

describe('boundary conditions', () => {
  it('with no initially infectious people nothing ever changes', () => {
    const p = { ...base, initialInfectious: 0, startingImmunity: 0.3 };
    const t = simulate(p);
    const s0 = t.susceptible[0]!;
    const r0 = t.recovered[0]!;
    expect(s0).toBeCloseTo(700, 9);
    everySample(t, (s, i, r) => {
      expect(s).toBe(s0);
      expect(i).toBe(0);
      expect(r).toBe(r0);
    });
    const summary = summarize(t);
    expect(summary.peakInfectious).toBe(0);
    expect(summary.totalNewInfections).toBe(0);
    expect(summary.growsInitially).toBe(false);
  });

  it('with 100% starting immunity there is nobody to infect', () => {
    const t = simulate({ ...base, startingImmunity: 1 });
    everySample(t, (s) => expect(s).toBe(0));
    expect(summarize(t).totalNewInfections).toBe(0);
    expect(summarize(t).attackRate).toBe(0);
  });

  it('with β = 0 infections only decline (exponential recovery)', () => {
    const p = { ...base, transmissionRate: 0 };
    const t = simulate(p);
    const day10 = stateAtTime(t, 10).infectious;
    expect(day10).toBeCloseTo(5 * Math.exp(-0.2 * 10), 6);
    expect(t.susceptible.at(-1)).toBe(t.susceptible[0]);
  });

  it('when everyone starts infectious, all eventually recover', () => {
    const t = simulate({ ...base, initialInfectious: 1000, durationDays: 200 });
    expect(t.susceptible[0]).toBe(0);
    expect(t.recovered.at(-1)!).toBeGreaterThan(999.9);
  });

  it('builds the starting state from the immunity fraction', () => {
    const s = initialState({ ...base, startingImmunity: 0.6 });
    expect(s.infectious).toBe(5);
    expect(s.recovered).toBeCloseTo(0.6 * 995, 10);
    expect(s.susceptible).toBeCloseTo(0.4 * 995, 10);
  });

  it('rejects invalid parameters with a descriptive error', () => {
    expect(() => simulate({ ...base, population: 0 })).toThrow(ParameterError);
    expect(() => simulate({ ...base, initialInfectious: -1 })).toThrow(/Initial infectious/);
    expect(() => simulate({ ...base, initialInfectious: 2000 })).toThrow(/cannot exceed/);
    expect(() => simulate({ ...base, startingImmunity: 1.2 })).toThrow(/Starting immunity/);
    expect(() => simulate({ ...base, recoveryRate: 0 })).toThrow(/Recovery rate/);
    expect(() => simulate({ ...base, transmissionRate: Number.NaN })).toThrow(/Transmission/);
    expect(() => simulate({ ...base, durationDays: 0 })).toThrow(/Duration/);
    expect(() => simulate(base, { stepSize: 0 })).toThrow(/Step size/);
    expect(findParameterProblems(base)).toEqual([]);
  });
});

describe('determinism and replay', () => {
  it('identical inputs give bit-for-bit identical trajectories', () => {
    expect(simulate(base)).toEqual(simulate(base));
  });

  it('running a scenario, then another, then the first again reproduces it exactly', () => {
    const first = simulate(base);
    simulate({ ...base, transmissionRate: 0.9, startingImmunity: 0.4 });
    const replay = simulate(base);
    expect(replay.infectious).toEqual(first.infectious);
  });

  it('samples land on exact times', () => {
    const t = simulate(base, { samplesPerDay: 4 });
    expect(t.time.length).toBe(160 * 4 + 1);
    expect(t.time[4]).toBe(1);
    expect(t.time.at(-1)).toBe(160);
  });
});

describe('agreement with exact analytical results', () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))('final size matches the final-size equation (%s)', (_n, preset) => {
    const p = toParameters({ presetId: preset.id, startingImmunity: 0, initialInfectious: 5 }, 600);
    const t = simulate(p);
    const exact = analyticalFinalSusceptible(p);
    expect(Math.abs(t.susceptible.at(-1)! - exact)).toBeLessThan(0.05);
  });

  it('final size matches with starting immunity too', () => {
    const p = { ...base, startingImmunity: 0.35, durationDays: 600 };
    const t = simulate(p);
    expect(t.susceptible.at(-1)!).toBeCloseTo(analyticalFinalSusceptible(p), 1);
  });

  it('peak height matches the conserved-quantity formula', () => {
    for (const beta of [0.3, 0.5, 0.8]) {
      const p = { ...base, transmissionRate: beta, durationDays: 400 };
      const t = simulate(p, { samplesPerDay: 20 });
      expect(summarize(t).peakInfectious).toBeCloseTo(analyticalPeakInfectious(p), 1);
    }
  });

  it('the peak occurs when the effective reproduction number crosses 1', () => {
    const p = base;
    const t = simulate(p, { samplesPerDay: 20 });
    const sum = summarize(t);
    const sAtPeak = stateAtTime(t, sum.peakTime).susceptible;
    const reAtPeak = effectiveReproductionNumber(sum.r0, sAtPeak, p.population);
    expect(reAtPeak).toBeCloseTo(1, 2);
  });

  it('RK4 converges toward the same answer as Euler with a tiny step', () => {
    const p = { ...base, durationDays: 60 };
    const rk = simulate(p, { method: 'rk4', stepSize: 0.25 });
    const fine = simulate(p, { method: 'euler', stepSize: 0.0005 });
    const coarseEuler = simulate(p, { method: 'euler', stepSize: 0.25 });
    const errRk = Math.abs(rk.infectious.at(-1)! - fine.infectious.at(-1)!);
    const errEuler = Math.abs(coarseEuler.infectious.at(-1)! - fine.infectious.at(-1)!);
    expect(errRk).toBeLessThan(errEuler);
  });
});

describe('starting immunity and the threshold', () => {
  it('computes R0, Re and the immunity threshold', () => {
    expect(basicReproductionNumber(base)).toBeCloseTo(2.5, 12);
    expect(effectiveReproductionNumber(2.5, 400, 1000)).toBeCloseTo(1, 12);
    expect(immunityThreshold(2.5)).toBeCloseTo(0.6, 12);
    expect(immunityThreshold(0.8)).toBe(0);
  });

  it('above the threshold, infections never grow', () => {
    const t = simulate({ ...base, startingImmunity: 0.65 });
    for (let k = 1; k < t.time.length; k++) {
      expect(t.infectious[k]!).toBeLessThanOrEqual(t.infectious[k - 1]! + 1e-12);
    }
    expect(summarize(t).growsInitially).toBe(false);
  });

  it('more starting immunity never increases the peak or total infections', () => {
    let prevPeak = Infinity;
    let prevTotal = Infinity;
    for (const immunity of [0, 0.2, 0.4, 0.6, 0.8]) {
      const s = summarize(simulate({ ...base, startingImmunity: immunity, durationDays: 400 }));
      expect(s.peakInfectious).toBeLessThanOrEqual(prevPeak);
      expect(s.totalNewInfections).toBeLessThanOrEqual(prevTotal);
      prevPeak = s.peakInfectious;
      prevTotal = s.totalNewInfections;
    }
  });
});

describe('interpolated playback state', () => {
  it('interpolates between samples and clamps outside the run', () => {
    const t = simulate(base);
    const a = stateAtTime(t, 10);
    const b = stateAtTime(t, 10.25);
    const mid = stateAtTime(t, 10.125);
    expect(mid.infectious).toBeCloseTo((a.infectious + b.infectious) / 2, 10);
    expect(mid.susceptible + mid.infectious + mid.recovered).toBeCloseTo(1000, 9);
    expect(stateAtTime(t, -5)).toEqual(stateAtTime(t, 0));
    expect(stateAtTime(t, 1e6)).toEqual(stateAtTime(t, 160));
  });
});

describe('presets', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))('preset %s runs long enough for the epidemic to end', (_id, preset) => {
    const t = simulate(toParameters({ presetId: preset.id, startingImmunity: 0, initialInfectious: 5 }));
    expect(t.infectious.at(-1)!).toBeLessThan(1);
  });
});
