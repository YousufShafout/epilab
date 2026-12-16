import { useId } from 'react';
import {
  basicReproductionNumber,
  getPreset,
  immunityThreshold,
  PRESETS,
  type PresetId,
  type ScenarioConfig,
} from '../model';

interface Props {
  config: ScenarioConfig;
  onChange: (next: ScenarioConfig) => void;
  /** Accessible name prefix, e.g. "Scenario A". */
  name?: string;
  showInitialInfectious?: boolean;
  showDescription?: boolean;
}

export const MAX_STARTING_IMMUNITY = 0.95;
export const MAX_INITIAL_INFECTIOUS = 50;

export function ScenarioControls({
  config,
  onChange,
  name,
  showInitialInfectious = true,
  showDescription = true,
}: Props) {
  const id = useId();
  const preset = getPreset(config.presetId);
  const r0 = basicReproductionNumber(preset);
  const threshold = immunityThreshold(r0);
  const immunityPct = Math.round(config.startingImmunity * 100);
  const thresholdPct = (threshold / MAX_STARTING_IMMUNITY) * 100;
  const prefix = name ? `${name}: ` : '';

  return (
    <div className="stack scenario-controls" style={{ '--stack-gap': 'var(--s-5)' } as React.CSSProperties}>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-preset`}>
          <span>{prefix}Classroom preset</span>
        </label>
        <select
          id={`${id}-preset`}
          value={config.presetId}
          onChange={(e) => onChange({ ...config, presetId: e.target.value as PresetId })}
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {showDescription && (
          <p className="field__hint">
            {preset.description} <span className="num">β = {preset.transmissionRate}</span>,{' '}
            <span className="num">γ = {preset.recoveryRate}</span>, <span className="num">R₀ = {r0.toFixed(1)}</span>.
          </p>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor={`${id}-immunity`}>
          <span>{prefix}Starting immunity</span>
          <span className="field__value">{immunityPct}%</span>
        </label>
        <div className="range-with-marker">
          <input
            id={`${id}-immunity`}
            type="range"
            min={0}
            max={MAX_STARTING_IMMUNITY * 100}
            step={1}
            value={immunityPct}
            style={{ '--pct': `${(immunityPct / (MAX_STARTING_IMMUNITY * 100)) * 100}%` } as React.CSSProperties}
            aria-valuetext={`${immunityPct}% of the population immune at the start`}
            aria-describedby={`${id}-immunity-hint`}
            onChange={(e) => onChange({ ...config, startingImmunity: Number(e.target.value) / 100 })}
          />
          {threshold > 0 && threshold <= MAX_STARTING_IMMUNITY && (
            <span className="range-marker" style={{ left: `${thresholdPct}%` }} aria-hidden="true">
              <span className="range-marker__label num">{Math.round(threshold * 100)}%</span>
            </span>
          )}
        </div>
        <p className="field__hint" id={`${id}-immunity-hint`}>
          Share of people who start in R. The tick marks this preset&rsquo;s threshold, 1 − 1/R₀ ={' '}
          {Math.round(threshold * 100)}%. Above it, infections cannot grow in this model.
        </p>
      </div>

      {showInitialInfectious && (
        <div className="field">
          <label className="field__label" htmlFor={`${id}-infectious`}>
            <span>{prefix}Initially infectious</span>
            <span className="field__value">{config.initialInfectious} people</span>
          </label>
          <input
            id={`${id}-infectious`}
            type="range"
            min={0}
            max={MAX_INITIAL_INFECTIOUS}
            step={1}
            value={config.initialInfectious}
            style={{ '--pct': `${(config.initialInfectious / MAX_INITIAL_INFECTIOUS) * 100}%` } as React.CSSProperties}
            aria-valuetext={`${config.initialInfectious} people infectious at the start`}
            onChange={(e) => onChange({ ...config, initialInfectious: Number(e.target.value) })}
          />
          <p className="field__hint">Set to 0 to see that nothing happens without an initial infection.</p>
        </div>
      )}
    </div>
  );
}
