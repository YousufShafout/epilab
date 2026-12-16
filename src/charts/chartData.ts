/**
 * Pure helpers that turn trajectories into chart-ready data.
 * Kept free of React so they can be unit-tested directly.
 */
import type { Trajectory } from '../model';
import { COMPARTMENTS, type CompartmentKey } from '../lib/compartments';

export interface ChartSeries {
  readonly id: string;
  readonly label: string;
  readonly color: string;
  /** SVG dash pattern, '' for solid. */
  readonly dash: string;
  readonly values: readonly number[];
  readonly strokeWidth?: number;
}

export type Scale = ((v: number) => number) & { invert: (px: number) => number };

export function linearScale(domain: readonly [number, number], range: readonly [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  const fn = ((v: number) => r0 + ((v - d0) / span) * (r1 - r0)) as Scale;
  fn.invert = (px: number) => d0 + ((px - r0) / (r1 - r0 || 1)) * span;
  return fn;
}

/** "Nice" tick values (1, 2, 2.5, 5 × 10ⁿ steps) covering [min, max]. */
export function niceTicks(min: number, max: number, target = 5): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / Math.max(target, 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const ticks: number[] = [];
  const first = Math.ceil(min / step - 1e-9) * step;
  for (let v = first; v <= max + step * 1e-9; v += step) ticks.push(Math.round(v / step) * step + 0); // "+ 0" turns -0 into 0
  return ticks;
}

/** SVG path for a polyline through (x[k], y[k]). */
export function linePath(xs: readonly number[], ys: readonly number[], x: Scale, y: Scale): string {
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return '';
  let d = `M${x(xs[0]!).toFixed(2)},${y(ys[0]!).toFixed(2)}`;
  for (let k = 1; k < n; k++) d += `L${x(xs[k]!).toFixed(2)},${y(ys[k]!).toFixed(2)}`;
  return d;
}

/** Closed SVG path for the band between `lower` and `upper` curves. */
export function bandPath(
  xs: readonly number[],
  lower: readonly number[],
  upper: readonly number[],
  x: Scale,
  y: Scale,
): string {
  const n = xs.length;
  if (n === 0) return '';
  let d = `M${x(xs[0]!).toFixed(2)},${y(upper[0]!).toFixed(2)}`;
  for (let k = 1; k < n; k++) d += `L${x(xs[k]!).toFixed(2)},${y(upper[k]!).toFixed(2)}`;
  for (let k = n - 1; k >= 0; k--) d += `L${x(xs[k]!).toFixed(2)},${y(lower[k]!).toFixed(2)}`;
  return `${d}Z`;
}

/** Index of the sample nearest to time t. */
export function nearestIndex(time: readonly number[], t: number): number {
  if (time.length === 0) return 0;
  const dt = (time[1] ?? 1) - (time[0] ?? 0) || 1;
  const k = Math.round((t - (time[0] ?? 0)) / dt);
  return Math.min(Math.max(k, 0), time.length - 1);
}

/** S, I and R series for a trajectory, using the shared compartment styles. */
export function compartmentSeries(
  t: Trajectory,
  keys: readonly CompartmentKey[] = ['susceptible', 'infectious', 'recovered'],
): ChartSeries[] {
  return COMPARTMENTS.filter((c) => keys.includes(c.key)).map((c) => ({
    id: c.key,
    label: c.label,
    color: c.color,
    dash: c.dash,
    values: t[c.key],
    strokeWidth: c.key === 'infectious' ? 2.5 : 2,
  }));
}

/** Converts absolute counts to proportions of the population. */
export function toProportions(t: Trajectory): { s: number[]; i: number[]; r: number[] } {
  const n = t.parameters.population;
  return {
    s: t.susceptible.map((v) => v / n),
    i: t.infectious.map((v) => v / n),
    r: t.recovered.map((v) => v / n),
  };
}

export interface TableRow {
  readonly day: number;
  readonly values: readonly number[];
}

/** Rows sampled every `everyDays` days, for accessible data tables. */
export function tableRows(time: readonly number[], series: readonly ChartSeries[], everyDays: number): TableRow[] {
  const rows: TableRow[] = [];
  const end = time[time.length - 1] ?? 0;
  for (let day = 0; day <= end + 1e-9; day += everyDays) {
    const k = nearestIndex(time, day);
    rows.push({ day: Math.round(day), values: series.map((s) => s.values[k] ?? 0) });
  }
  return rows;
}
