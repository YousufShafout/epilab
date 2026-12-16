/**
 * Pure logic behind the population visualisation.
 *
 * The SIR model has no spatial structure, so neither does this picture. Dots
 * sit in a fixed "sunflower" arrangement inside a circular dish, and a seeded
 * random order decides which dots change state first. Because the model's
 * cumulative infections and recoveries only ever grow, each dot changes state
 * at most twice (S → I → R). That means no flicker and fully deterministic scrubbing.
 */
import type { SirState } from '../../model';

export const DotState = {
  Susceptible: 0,
  Infectious: 1,
  Recovered: 2,
  ImmuneAtStart: 3,
} as const;
export type DotState = (typeof DotState)[keyof typeof DotState];

export interface Point {
  readonly x: number;
  readonly y: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Vogel's sunflower spiral: evenly spaced points in the unit disk. */
export function sunflowerLayout(count: number): Point[] {
  const pts: Point[] = [];
  for (let k = 0; k < count; k++) {
    const r = Math.sqrt((k + 0.5) / count);
    const theta = k * GOLDEN_ANGLE;
    pts.push({ x: r * Math.cos(theta), y: r * Math.sin(theta) });
  }
  return pts;
}

export interface DotCounts {
  readonly immuneAtStart: number;
  readonly recovered: number;
  readonly infectious: number;
  readonly susceptible: number;
}

/**
 * Converts continuous compartment values to whole numbers of dots.
 * `immuneAtStartPeople` is R(0), the people who began immune; recoveries from
 * infection are R(t) − R(0).
 */
export function dotCounts(
  state: SirState,
  immuneAtStartPeople: number,
  population: number,
  dots: number,
): DotCounts {
  if (population <= 0 || dots <= 0) return { immuneAtStart: 0, recovered: 0, infectious: 0, susceptible: 0 };
  const scale = dots / population;
  const immuneAtStart = Math.min(dots, Math.round(immuneAtStartPeople * scale));
  const recoveredFromInfection = Math.max(0, state.recovered - immuneAtStartPeople);
  let everInfected = Math.round((state.infectious + recoveredFromInfection) * scale);
  everInfected = Math.min(everInfected, dots - immuneAtStart);
  const recovered = Math.min(everInfected, Math.round(recoveredFromInfection * scale));
  return {
    immuneAtStart,
    recovered,
    infectious: everInfected - recovered,
    susceptible: dots - immuneAtStart - everInfected,
  };
}

/**
 * Assigns a state to every dot. `order` is a permutation of dot indices.
 * The first block is immune from the start, the next block has been
 * infected (oldest infections recover first), and the rest are susceptible.
 */
export function assignDotStates(order: readonly number[], counts: DotCounts, out?: Uint8Array): Uint8Array {
  const states = out ?? new Uint8Array(order.length);
  const everInfected = counts.recovered + counts.infectious;
  for (let pos = 0; pos < order.length; pos++) {
    const dot = order[pos]!;
    let s: DotState;
    if (pos < counts.immuneAtStart) s = DotState.ImmuneAtStart;
    else if (pos < counts.immuneAtStart + counts.recovered) s = DotState.Recovered;
    else if (pos < counts.immuneAtStart + everInfected) s = DotState.Infectious;
    else s = DotState.Susceptible;
    states[dot] = s;
  }
  return states;
}
