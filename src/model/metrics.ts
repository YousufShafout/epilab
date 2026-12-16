/**
 * Derived quantities and analytical results for the SIR model.
 * Pure functions over parameters and precomputed trajectories.
 */
import type { SirParameters, SirState, Trajectory } from './types';
import { initialState } from './sir';

/** Basic reproduction number R₀ = β / γ. */
export function basicReproductionNumber(p: Pick<SirParameters, 'transmissionRate' | 'recoveryRate'>): number {
  return p.transmissionRate / p.recoveryRate;
}

/** Effective reproduction number Rₑ = R₀ · S / N. */
export function effectiveReproductionNumber(r0: number, susceptible: number, population: number): number {
  return population > 0 ? (r0 * susceptible) / population : 0;
}

/**
 * Immunity threshold of the simplified model: the immune fraction above which
 * Rₑ < 1 from the start, so infections cannot grow. 1 − 1/R₀ (0 if R₀ ≤ 1).
 */
export function immunityThreshold(r0: number): number {
  return r0 > 1 ? 1 - 1 / r0 : 0;
}

export function sampleCount(t: Trajectory): number {
  return t.time.length;
}

export function lastTime(t: Trajectory): number {
  return t.time[t.time.length - 1] ?? 0;
}

/** Exact sample at index k (clamped to the valid range). */
export function stateAtIndex(t: Trajectory, k: number): SirState {
  const idx = Math.min(Math.max(Math.round(k), 0), t.time.length - 1);
  return {
    susceptible: t.susceptible[idx] ?? 0,
    infectious: t.infectious[idx] ?? 0,
    recovered: t.recovered[idx] ?? 0,
  };
}

/**
 * State at an arbitrary time, linearly interpolated between samples.
 * Used for smooth playback. Times outside the run are clamped. Linear
 * interpolation of conserving samples is itself conserving.
 */
export function stateAtTime(t: Trajectory, time: number): SirState {
  const end = lastTime(t);
  const clamped = Math.min(Math.max(time, 0), end);
  const perDay = t.options.samplesPerDay;
  const pos = clamped * perDay;
  const k0 = Math.floor(pos);
  const k1 = Math.min(k0 + 1, t.time.length - 1);
  const w = pos - k0;
  const a = stateAtIndex(t, k0);
  if (k1 === k0 || w === 0) return a;
  const b = stateAtIndex(t, k1);
  return {
    susceptible: a.susceptible + (b.susceptible - a.susceptible) * w,
    infectious: a.infectious + (b.infectious - a.infectious) * w,
    recovered: a.recovered + (b.recovered - a.recovered) * w,
  };
}

export interface TrajectorySummary {
  readonly r0: number;
  /** Rₑ at t = 0. */
  readonly initialEffectiveR: number;
  readonly peakInfectious: number;
  readonly peakTime: number;
  readonly initialSusceptible: number;
  readonly finalSusceptible: number;
  readonly finalRecovered: number;
  /** People who moved S → I during the simulated period. */
  readonly totalNewInfections: number;
  /** Fraction of initially susceptible people infected during the run. */
  readonly attackRate: number;
  /** True if the number of infectious people grows at the start. */
  readonly growsInitially: boolean;
  /** First time after the peak at which fewer than one person is infectious, or null. */
  readonly timeBelowOneInfectious: number | null;
}

export function summarize(t: Trajectory): TrajectorySummary {
  const p = t.parameters;
  const r0 = basicReproductionNumber(p);
  const s0 = t.susceptible[0] ?? 0;
  const i0 = t.infectious[0] ?? 0;

  let peakIdx = 0;
  for (let k = 1; k < t.infectious.length; k++) {
    if ((t.infectious[k] ?? 0) > (t.infectious[peakIdx] ?? 0)) peakIdx = k;
  }

  let timeBelowOne: number | null = null;
  for (let k = peakIdx; k < t.infectious.length; k++) {
    if ((t.infectious[k] ?? 0) < 1) {
      timeBelowOne = t.time[k] ?? null;
      break;
    }
  }

  const last = t.time.length - 1;
  const sEnd = t.susceptible[last] ?? 0;
  const initialEffectiveR = effectiveReproductionNumber(r0, s0, p.population);
  return {
    r0,
    initialEffectiveR,
    peakInfectious: t.infectious[peakIdx] ?? 0,
    peakTime: t.time[peakIdx] ?? 0,
    initialSusceptible: s0,
    finalSusceptible: sEnd,
    finalRecovered: t.recovered[last] ?? 0,
    totalNewInfections: s0 - sEnd,
    attackRate: s0 > 0 ? (s0 - sEnd) / s0 : 0,
    growsInitially: i0 > 0 && initialEffectiveR > 1,
    timeBelowOneInfectious: timeBelowOne,
  };
}

/**
 * Analytical final size: the number of susceptible people left once the
 * epidemic has fully ended (t → ∞). Solves
 *
 *   ln(S₀ / S∞) = (R₀ / N) · (S₀ + I₀ − S∞)
 *
 * by bisection. Derived by dividing dS/dt by dR/dt and integrating.
 * Used to check the numerical engine against an exact result.
 */
export function analyticalFinalSusceptible(p: SirParameters): number {
  const { susceptible: s0, infectious: i0 } = initialState(p);
  if (s0 <= 0) return 0;
  if (i0 <= 0 || p.transmissionRate === 0) return s0;
  const r0 = basicReproductionNumber(p);
  const n = p.population;
  // f(x) is convex on (0, S₀], f(0⁺) = +∞ and f(S₀) = −R₀·I₀/N < 0, so it has a single root there.
  const f = (x: number) => Math.log(s0 / x) - (r0 / n) * (s0 + i0 - x);
  let lo = Number.MIN_VALUE;
  let hi = s0;
  for (let iter = 0; iter < 200; iter++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Analytical peak of I(t), from the conserved quantity
 *   S + I − (N / R₀) · ln S = constant.
 * If S₀ ≤ N / R₀ the infectious count never rises and the peak is I₀.
 */
export function analyticalPeakInfectious(p: SirParameters): number {
  const { susceptible: s0, infectious: i0 } = initialState(p);
  const r0 = basicReproductionNumber(p);
  const n = p.population;
  if (i0 <= 0) return 0;
  if (r0 === 0 || s0 <= n / r0) return i0;
  return i0 + s0 - (n / r0) * (1 + Math.log((s0 * r0) / n));
}
