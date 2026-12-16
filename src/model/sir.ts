/**
 * Deterministic SIR (Susceptible – Infectious – Recovered) model.
 *
 *   dS/dt = −β · S · I / N
 *   dI/dt =  β · S · I / N − γ · I
 *   dR/dt =  γ · I
 *
 * The system is integrated numerically with a fixed step (RK4 by default,
 * forward Euler available for comparison). After every step the state is
 * projected back onto the physically meaningful set
 *   { S ≥ 0, I ≥ 0, R ≥ 0, S + I + R = N }
 * so that population is conserved exactly and no compartment goes negative,
 * even with coarse step sizes. For the step sizes used in the app the
 * projection only removes floating-point round-off.
 */
import type {
  SimulationOptions,
  SirParameters,
  SirState,
  Trajectory,
} from './types';

export const DEFAULT_OPTIONS: SimulationOptions = {
  stepSize: 0.05,
  method: 'rk4',
  samplesPerDay: 4,
};

/** Upper bound on simulated days, protecting the browser from runaway input. */
export const MAX_DURATION_DAYS = 2000;

export class ParameterError extends RangeError {
  override name = 'ParameterError';
}

const isFiniteNumber = (x: number): boolean => typeof x === 'number' && Number.isFinite(x);

/** Returns human-readable problems with the parameters (empty = valid). */
export function findParameterProblems(p: SirParameters): string[] {
  const problems: string[] = [];
  const check = (ok: boolean, msg: string) => {
    if (!ok) problems.push(msg);
  };
  check(isFiniteNumber(p.population) && p.population > 0, 'Population must be a positive number.');
  check(
    isFiniteNumber(p.initialInfectious) && p.initialInfectious >= 0,
    'Initial infectious count must be zero or positive.',
  );
  check(
    !(p.initialInfectious > p.population),
    'Initial infectious count cannot exceed the population.',
  );
  check(
    isFiniteNumber(p.startingImmunity) && p.startingImmunity >= 0 && p.startingImmunity <= 1,
    'Starting immunity must be a fraction between 0 and 1.',
  );
  check(
    isFiniteNumber(p.transmissionRate) && p.transmissionRate >= 0,
    'Transmission rate β must be zero or positive.',
  );
  check(isFiniteNumber(p.recoveryRate) && p.recoveryRate > 0, 'Recovery rate γ must be positive.');
  check(
    isFiniteNumber(p.durationDays) && p.durationDays > 0 && p.durationDays <= MAX_DURATION_DAYS,
    `Duration must be between 0 and ${MAX_DURATION_DAYS} days.`,
  );
  return problems;
}

export function assertValidParameters(p: SirParameters): void {
  const problems = findParameterProblems(p);
  if (problems.length > 0) throw new ParameterError(problems.join(' '));
}

function assertValidOptions(o: SimulationOptions): void {
  if (!(isFiniteNumber(o.stepSize) && o.stepSize > 0 && o.stepSize <= 1)) {
    throw new ParameterError('Step size must be in (0, 1] days.');
  }
  if (!(Number.isInteger(o.samplesPerDay) && o.samplesPerDay >= 1 && o.samplesPerDay <= 100)) {
    throw new ParameterError('samplesPerDay must be an integer between 1 and 100.');
  }
}

/**
 * Builds the t = 0 state. The `startingImmunity` fraction of everyone who is
 * not initially infectious begins in R; the rest begin in S.
 */
export function initialState(p: SirParameters): SirState {
  const nonInfectious = p.population - p.initialInfectious;
  const recovered = p.startingImmunity * nonInfectious;
  return {
    susceptible: nonInfectious - recovered,
    infectious: p.initialInfectious,
    recovered,
  };
}

/** Right-hand side of the SIR equations: (dS/dt, dI/dt, dR/dt). */
export function derivatives(
  s: number,
  i: number,
  p: Pick<SirParameters, 'population' | 'transmissionRate' | 'recoveryRate'>,
): [dS: number, dI: number, dR: number] {
  const newInfections = (p.transmissionRate * s * i) / p.population;
  const recoveries = p.recoveryRate * i;
  return [-newInfections, newInfections - recoveries, recoveries];
}

/**
 * Projects a state onto { S, I, R ≥ 0, S + I + R = N }.
 * R is defined as the remainder, which makes conservation exact.
 */
export function project(s: number, i: number, n: number): SirState {
  const susceptible = Math.min(Math.max(s, 0), n);
  const infectious = Math.min(Math.max(i, 0), n - susceptible);
  const recovered = Math.max(n - susceptible - infectious, 0);
  return { susceptible, infectious, recovered };
}

/** One forward-Euler step of size h. */
export function stepEuler(state: SirState, h: number, p: SirParameters): SirState {
  const [dS, dI] = derivatives(state.susceptible, state.infectious, p);
  return project(state.susceptible + h * dS, state.infectious + h * dI, p.population);
}

/** One classical fourth-order Runge–Kutta step of size h. */
export function stepRK4(state: SirState, h: number, p: SirParameters): SirState {
  const s0 = state.susceptible;
  const i0 = state.infectious;
  const [s1, i1] = derivatives(s0, i0, p);
  const [s2, i2] = derivatives(s0 + (h / 2) * s1, i0 + (h / 2) * i1, p);
  const [s3, i3] = derivatives(s0 + (h / 2) * s2, i0 + (h / 2) * i2, p);
  const [s4, i4] = derivatives(s0 + h * s3, i0 + h * i3, p);
  const s = s0 + (h / 6) * (s1 + 2 * s2 + 2 * s3 + s4);
  const i = i0 + (h / 6) * (i1 + 2 * i2 + 2 * i3 + i4);
  return project(s, i, p.population);
}

/**
 * Runs the whole simulation and returns every output sample.
 *
 * The function is pure: identical inputs always give identical outputs, so
 * results are reproducible, replayable and safe to memoise.
 */
export function simulate(
  parameters: SirParameters,
  options: Partial<SimulationOptions> = {},
): Trajectory {
  const opts: SimulationOptions = { ...DEFAULT_OPTIONS, ...options };
  assertValidParameters(parameters);
  assertValidOptions(opts);

  const sampleInterval = 1 / opts.samplesPerDay;
  // Choose an internal step that divides the sample interval exactly, so
  // samples land on precise times and no step is partially taken.
  const subSteps = Math.max(1, Math.ceil(sampleInterval / opts.stepSize - 1e-9));
  const h = sampleInterval / subSteps;
  const totalSamples = Math.round(parameters.durationDays * opts.samplesPerDay);
  const step = opts.method === 'euler' ? stepEuler : stepRK4;

  const time: number[] = [0];
  const susceptible: number[] = [];
  const infectious: number[] = [];
  const recovered: number[] = [];

  let state = initialState(parameters);
  susceptible.push(state.susceptible);
  infectious.push(state.infectious);
  recovered.push(state.recovered);

  for (let k = 1; k <= totalSamples; k++) {
    for (let j = 0; j < subSteps; j++) state = step(state, h, parameters);
    time.push(k * sampleInterval);
    susceptible.push(state.susceptible);
    infectious.push(state.infectious);
    recovered.push(state.recovered);
  }

  return { parameters, options: opts, time, susceptible, infectious, recovered };
}
