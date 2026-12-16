/**
 * Generates plain-language explanations of the difference between two
 * scenarios from their computed summaries. Every sentence is conditional on
 * the actual numbers, so the text can never contradict the charts.
 */
import { immunityThreshold, type ScenarioConfig, type TrajectorySummary } from '../model';
import { formatPeople, formatPercent } from '../lib/format';

export interface ComparedScenario {
  readonly name: string;
  readonly config: ScenarioConfig;
  readonly summary: TrajectorySummary;
  /** People immune at t = 0. */
  readonly immuneAtStart: number;
}

export interface QuickComparison {
  readonly id: string;
  readonly label: string;
  readonly a: ScenarioConfig;
  readonly b: ScenarioConfig;
}

export const QUICK_COMPARISONS: readonly QuickComparison[] = [
  {
    id: 'immunity',
    label: 'Same spread, more immunity',
    a: { presetId: 'moderate', startingImmunity: 0, initialInfectious: 5 },
    b: { presetId: 'moderate', startingImmunity: 0.4, initialInfectious: 5 },
  },
  {
    id: 'threshold',
    label: 'Just below vs above the threshold',
    a: { presetId: 'moderate', startingImmunity: 0.5, initialInfectious: 5 },
    b: { presetId: 'moderate', startingImmunity: 0.65, initialInfectious: 5 },
  },
  {
    id: 'spread',
    label: 'Slow vs rapid spread',
    a: { presetId: 'slow', startingImmunity: 0, initialInfectious: 5 },
    b: { presetId: 'rapid', startingImmunity: 0, initialInfectious: 5 },
  },
];

function pctChange(from: number, to: number): number {
  return from > 0 ? (to - from) / from : 0;
}

export function explainComparison(a: ComparedScenario, b: ComparedScenario): string[] {
  const out: string[] = [];
  const sa = a.summary;
  const sb = b.summary;

  // 1. Starting conditions
  out.push(
    `${a.name} starts with ${formatPercent(a.config.startingImmunity)} of people immune, so its effective reproduction number on day 0 is Rₑ = ${sa.initialEffectiveR.toFixed(2)}. ${b.name} starts with ${formatPercent(b.config.startingImmunity)} immune and Rₑ = ${sb.initialEffectiveR.toFixed(2)}.`,
  );

  // 2. Growth or no growth
  const describeNoGrowth = (s: ComparedScenario) => {
    if (s.config.initialInfectious === 0) return `${s.name} has nobody infectious at the start, so nothing changes.`;
    const th = immunityThreshold(s.summary.r0);
    if (s.summary.r0 > 1 && s.config.startingImmunity >= th)
      return `In ${s.name}, starting immunity (${formatPercent(s.config.startingImmunity)}) is at or above this preset's threshold of ${formatPercent(th)}, so Rₑ is below 1 from day 0. Infections only decline. There is no epidemic wave in this model.`;
    return `In ${s.name}, Rₑ starts at or below 1, so the number of infectious people does not grow.`;
  };
  if (sa.growsInitially && sb.growsInitially) {
    out.push('In both scenarios Rₑ starts above 1, so infections first grow, reach a peak, and then decline.');
  } else {
    if (!sa.growsInitially) out.push(describeNoGrowth(a));
    if (!sb.growsInitially) out.push(describeNoGrowth(b));
  }

  // 3. Peak comparison
  if (sa.growsInitially || sb.growsInitially) {
    const [hi, lo] = sa.peakInfectious >= sb.peakInfectious ? [a, b] : [b, a];
    const change = pctChange(hi.summary.peakInfectious, lo.summary.peakInfectious);
    let sentence = `The highest number infectious at one time is ${formatPeople(hi.summary.peakInfectious)} in ${hi.name} versus ${formatPeople(lo.summary.peakInfectious)} in ${lo.name}`;
    if (hi.summary.peakInfectious > 0 && Math.abs(change) >= 0.01) sentence += ` (${formatPercent(-change)} lower)`;
    sentence += '.';
    if (lo.summary.growsInitially && hi.summary.growsInitially) {
      const dt = Math.round(lo.summary.peakTime - hi.summary.peakTime);
      if (Math.abs(dt) >= 1) {
        sentence += ` ${lo.name}'s peak comes ${Math.abs(dt)} days ${dt > 0 ? 'later' : 'earlier'}.`;
      }
    }
    out.push(sentence);
  }

  // 4. Total infections + indirect protection
  out.push(
    `During the simulated period, ${formatPeople(sa.totalNewInfections)} people are infected in ${a.name} (${formatPercent(sa.attackRate)} of those initially susceptible) and ${formatPeople(sb.totalNewInfections)} in ${b.name} (${formatPercent(sb.attackRate)}).`,
  );

  const [moreImmune, lessImmune] = b.immuneAtStart >= a.immuneAtStart ? [b, a] : [a, b];
  const extraImmune = moreImmune.immuneAtStart - lessImmune.immuneAtStart;
  const avoided = lessImmune.summary.totalNewInfections - moreImmune.summary.totalNewInfections;
  if (a.config.presetId === b.config.presetId && extraImmune >= 1 && avoided > extraImmune + 1) {
    out.push(
      `${moreImmune.name} has ${formatPeople(extraImmune)} more people immune at the start, yet ${formatPeople(avoided)} fewer infections. The difference is larger than the number of extra immune people. Immune people also lower the chance that an infectious person meets someone susceptible. In the model this indirect effect protects people who are not immune themselves.`,
    );
  }

  if (a.config.presetId !== b.config.presetId) {
    out.push(
      `The two presets differ in transmission rate β (R₀ = ${sa.r0.toFixed(1)} vs ${sb.r0.toFixed(1)}). A higher R₀ gives a faster, taller and earlier peak, and leaves fewer people susceptible at the end.`,
    );
  }

  return out;
}

export const COMPARISON_CAVEAT =
  'These differences follow from the simplified model’s assumptions: homogeneous mixing, fixed rates, permanent immunity, and a closed fictional population. They are not predictions for any real population or disease.';
