import { describe, expect, it } from 'vitest';
import { simulate, summarize, toParameters, getPreset, type ScenarioConfig } from '../../src/model';
import { explainComparison, QUICK_COMPARISONS } from '../../src/content/compare';

function scenario(name: string, config: ScenarioConfig, duration: number) {
  const t = simulate(toParameters(config, duration));
  return { name, config, summary: summarize(t), immuneAtStart: t.recovered[0]! };
}

function pair(a: ScenarioConfig, b: ScenarioConfig) {
  const d = Math.max(getPreset(a.presetId).durationDays, getPreset(b.presetId).durationDays);
  return [scenario('Scenario A', a, d), scenario('Scenario B', b, d)] as const;
}

describe('scenario comparison', () => {
  it('more starting immunity gives a lower peak and fewer infections, and the text says so', () => {
    const [a, b] = pair(QUICK_COMPARISONS[0]!.a, QUICK_COMPARISONS[0]!.b);
    expect(b.summary.peakInfectious).toBeLessThan(a.summary.peakInfectious);
    expect(b.summary.totalNewInfections).toBeLessThan(a.summary.totalNewInfections);
    const text = explainComparison(a, b).join(' ');
    expect(text).toMatch(/In both scenarios Rₑ starts above 1/);
    expect(text).toMatch(/lower/);
    expect(text).toMatch(/later/);
    // Indirect protection is only claimed when the numbers support it.
    const avoided = a.summary.totalNewInfections - b.summary.totalNewInfections;
    const extraImmune = b.immuneAtStart - a.immuneAtStart;
    expect(avoided).toBeGreaterThan(extraImmune);
    expect(text).toMatch(/indirect effect/);
  });

  it('explains when one scenario is above the immunity threshold', () => {
    const [a, b] = pair(QUICK_COMPARISONS[1]!.a, QUICK_COMPARISONS[1]!.b);
    expect(a.summary.growsInitially).toBe(true);
    expect(b.summary.growsInitially).toBe(false);
    const text = explainComparison(a, b).join(' ');
    expect(text).toMatch(/Scenario B.*threshold of 60%/);
    expect(text).toMatch(/no epidemic wave/);
  });

  it('mentions the differing presets when spread rates differ', () => {
    const [a, b] = pair(QUICK_COMPARISONS[2]!.a, QUICK_COMPARISONS[2]!.b);
    const text = explainComparison(a, b).join(' ');
    expect(text).toMatch(/R₀ = 1\.5 vs 4\.0/);
    expect(b.summary.peakTime).toBeLessThan(a.summary.peakTime);
    expect(text).not.toMatch(/indirect effect/);
  });

  it('handles scenarios with no initially infectious people', () => {
    const [a, b] = pair(
      { presetId: 'moderate', startingImmunity: 0, initialInfectious: 0 },
      { presetId: 'moderate', startingImmunity: 0.2, initialInfectious: 0 },
    );
    const text = explainComparison(a, b);
    expect(text.join(' ')).toMatch(/nobody infectious at the start/);
    expect(a.summary.totalNewInfections).toBe(0);
  });

  it('identical scenarios are reported identically', () => {
    const [a, b] = pair(QUICK_COMPARISONS[0]!.a, QUICK_COMPARISONS[0]!.a);
    expect(a.summary).toEqual(b.summary);
  });
});
