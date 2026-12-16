import { describe, expect, it } from 'vitest';
import {
  bandPath,
  compartmentSeries,
  linePath,
  linearScale,
  nearestIndex,
  niceTicks,
  tableRows,
  toProportions,
} from '../../src/charts/chartData';
import { apportion } from '../../src/lib/format';
import { simulate } from '../../src/model';

const traj = simulate({
  population: 1000,
  initialInfectious: 5,
  startingImmunity: 0.2,
  transmissionRate: 0.5,
  recoveryRate: 0.2,
  durationDays: 100,
});

describe('chart data generation', () => {
  it('linear scales map and invert', () => {
    const x = linearScale([0, 100], [50, 550]);
    expect(x(0)).toBe(50);
    expect(x(100)).toBe(550);
    expect(x.invert(300)).toBe(50);
    const y = linearScale([0, 1000], [300, 0]);
    expect(y(500)).toBe(150);
  });

  it('nice ticks are round, ordered and cover the domain', () => {
    expect(niceTicks(0, 1000, 5)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(niceTicks(0, 140, 5)).toEqual([0, 50, 100]);
    expect(niceTicks(0, 140, 7)).toEqual([0, 20, 40, 60, 80, 100, 120, 140]);
    const t = niceTicks(0, 1, 4);
    expect(t[0]).toBe(0);
    expect(t.at(-1)).toBe(1);
    expect(niceTicks(5, 5)).toEqual([5]);
  });

  it('builds S, I and R series straight from the trajectory with distinct dash styles', () => {
    const s = compartmentSeries(traj);
    expect(s.map((x) => x.id)).toEqual(['susceptible', 'infectious', 'recovered']);
    expect(s[1]!.values).toBe(traj.infectious);
    expect(new Set(s.map((x) => x.dash)).size).toBe(3);
    expect(compartmentSeries(traj, ['infectious']).map((x) => x.id)).toEqual(['infectious']);
  });

  it('proportions sum to 1 at every time', () => {
    const p = toProportions(traj);
    p.s.forEach((v, k) => expect(v + p.i[k]! + p.r[k]!).toBeCloseTo(1, 12));
  });

  it('paths have one point per sample and bands are closed', () => {
    const x = linearScale([0, 100], [0, 100]);
    const y = linearScale([0, 1000], [100, 0]);
    const d = linePath(traj.time, traj.infectious, x, y);
    expect(d.startsWith('M')).toBe(true);
    expect((d.match(/L/g) ?? []).length).toBe(traj.time.length - 1);
    const band = bandPath(traj.time, traj.susceptible.map(() => 0), traj.susceptible, x, y);
    expect(band.endsWith('Z')).toBe(true);
    expect(linePath([], [], x, y)).toBe('');
  });

  it('nearest sample index is clamped and exact on sample times', () => {
    expect(nearestIndex(traj.time, 10)).toBe(40);
    expect(nearestIndex(traj.time, 10.1)).toBe(40);
    expect(nearestIndex(traj.time, -3)).toBe(0);
    expect(nearestIndex(traj.time, 1e6)).toBe(traj.time.length - 1);
  });

  it('accessible data-table rows are sampled at the requested interval', () => {
    const rows = tableRows(traj.time, compartmentSeries(traj), 10);
    expect(rows.map((r) => r.day)).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    expect(rows[2]!.values[1]).toBe(traj.infectious[80]);
  });

  it('largest-remainder apportionment sums exactly', () => {
    expect(apportion([1, 1, 1], 10)).toEqual([4, 3, 3]);
    expect(apportion([995, 5, 0], 500).reduce((a, b) => a + b, 0)).toBe(500);
    expect(apportion([0, 0], 10)).toEqual([0, 0]);
  });
});
