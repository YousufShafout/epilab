/**
 * Fixed, fictional classroom presets.
 *
 * These are NOT parameters for any real pathogen. They are round numbers
 * chosen so the three scenarios behave visibly differently in class:
 * the same mean infectious period (5 notional days, γ = 0.2/day) with
 * three different transmission rates, giving R₀ = 1.5, 2.5 and 4.0.
 */
import type { SirParameters } from './types';

export type PresetId = 'slow' | 'moderate' | 'rapid';

export interface ScenarioPreset {
  readonly id: PresetId;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly transmissionRate: number;
  readonly recoveryRate: number;
  readonly durationDays: number;
}

export const POPULATION = 1000;
export const DEFAULT_INITIAL_INFECTIOUS = 5;

export const PRESETS: readonly ScenarioPreset[] = [
  {
    id: 'slow',
    name: 'Scenario A — Slow spread',
    shortName: 'A · Slow',
    description: 'Each infectious person passes infection to 1.5 others in a fully susceptible population.',
    transmissionRate: 0.3,
    recoveryRate: 0.2,
    durationDays: 200,
  },
  {
    id: 'moderate',
    name: 'Scenario B — Moderate spread',
    shortName: 'B · Moderate',
    description: 'Each infectious person passes infection to 2.5 others in a fully susceptible population.',
    transmissionRate: 0.5,
    recoveryRate: 0.2,
    durationDays: 140,
  },
  {
    id: 'rapid',
    name: 'Scenario C — Rapid spread',
    shortName: 'C · Rapid',
    description: 'Each infectious person passes infection to 4 others in a fully susceptible population.',
    transmissionRate: 0.8,
    recoveryRate: 0.2,
    durationDays: 100,
  },
];

export function getPreset(id: PresetId): ScenarioPreset {
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown preset: ${id}`);
  return preset;
}

export interface ScenarioConfig {
  readonly presetId: PresetId;
  /** Fraction 0 – 0.95. */
  readonly startingImmunity: number;
  readonly initialInfectious: number;
}

export const DEFAULT_SCENARIO: ScenarioConfig = {
  presetId: 'moderate',
  startingImmunity: 0,
  initialInfectious: DEFAULT_INITIAL_INFECTIOUS,
};

export function toParameters(config: ScenarioConfig, durationOverride?: number): SirParameters {
  const preset = getPreset(config.presetId);
  return {
    population: POPULATION,
    initialInfectious: config.initialInfectious,
    startingImmunity: config.startingImmunity,
    transmissionRate: preset.transmissionRate,
    recoveryRate: preset.recoveryRate,
    durationDays: durationOverride ?? preset.durationDays,
  };
}
