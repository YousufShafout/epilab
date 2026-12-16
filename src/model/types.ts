/**
 * Core types for the EpiLab SIR engine.
 *
 * Everything in `src/model` is framework-free TypeScript: no React, no DOM.
 * That keeps the mathematics independently testable and reusable.
 */

/** Parameters describing one fictional, hypothetical scenario. */
export interface SirParameters {
  /** Total population size N (people). Must be > 0. */
  readonly population: number;
  /** Number of infectious people at t = 0, I(0). Must be ≥ 0 and ≤ N. */
  readonly initialInfectious: number;
  /**
   * Fraction (0 – 1) of the people who are *not* initially infectious that
   * start in the R compartment (immune). 0 = nobody immune, 0.6 = 60 % immune.
   */
  readonly startingImmunity: number;
  /** Transmission rate β (per day). Must be ≥ 0. */
  readonly transmissionRate: number;
  /** Recovery rate γ (per day) = 1 / mean infectious period. Must be > 0. */
  readonly recoveryRate: number;
  /** Simulated time span in (notional) days. Must be > 0. */
  readonly durationDays: number;
}

/** Instantaneous state of the three compartments. */
export interface SirState {
  readonly susceptible: number;
  readonly infectious: number;
  readonly recovered: number;
}

export type IntegrationMethod = 'rk4' | 'euler';

export interface SimulationOptions {
  /** Internal integration step h in days (smaller = more accurate). */
  readonly stepSize: number;
  /** Numerical method used to advance the equations. */
  readonly method: IntegrationMethod;
  /** How many output samples to record per day (output resolution). */
  readonly samplesPerDay: number;
}

/**
 * A complete precomputed run. All arrays have identical length; index k
 * corresponds to time `time[k]`. Playback, charts and comparisons are all
 * read-only views over this structure.
 */
export interface Trajectory {
  readonly parameters: SirParameters;
  readonly options: SimulationOptions;
  readonly time: readonly number[];
  readonly susceptible: readonly number[];
  readonly infectious: readonly number[];
  readonly recovered: readonly number[];
}
