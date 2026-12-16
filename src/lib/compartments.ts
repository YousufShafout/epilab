/**
 * Visual identity of each compartment. Colours follow the Okabe–Ito
 * colour-blind-safe palette (lightened for a dark background). Shape and dash
 * pattern give redundant encodings, so nothing relies on colour alone.
 */
export type CompartmentKey = 'susceptible' | 'infectious' | 'recovered';

export interface CompartmentStyle {
  readonly key: CompartmentKey;
  readonly letter: 'S' | 'I' | 'R';
  readonly label: string;
  readonly color: string;
  readonly cssVar: string;
  readonly shape: 'ring' | 'diamond' | 'square';
  /** SVG stroke-dasharray; '' = solid. */
  readonly dash: string;
  readonly description: string;
}

export const COMPARTMENTS: readonly CompartmentStyle[] = [
  {
    key: 'susceptible',
    letter: 'S',
    label: 'Susceptible',
    color: '#56b4e9',
    cssVar: 'var(--c-s)',
    shape: 'ring',
    dash: '7 5',
    description: 'Can become infected.',
  },
  {
    key: 'infectious',
    letter: 'I',
    label: 'Infectious',
    color: '#f0a52c',
    cssVar: 'var(--c-i)',
    shape: 'diamond',
    dash: '',
    description: 'Currently infected and able to infect others.',
  },
  {
    key: 'recovered',
    letter: 'R',
    label: 'Recovered',
    color: '#2fbf91',
    cssVar: 'var(--c-r)',
    shape: 'square',
    dash: '2 4',
    description: 'Recovered or removed; assumed immune for the rest of the run.',
  },
];

export const COMPARTMENT_BY_KEY: Record<CompartmentKey, CompartmentStyle> = {
  susceptible: COMPARTMENTS[0]!,
  infectious: COMPARTMENTS[1]!,
  recovered: COMPARTMENTS[2]!,
};
