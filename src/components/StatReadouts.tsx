import type { SirState, TrajectorySummary } from '../model';
import { effectiveReproductionNumber, immunityThreshold } from '../model';
import { COMPARTMENTS } from '../lib/compartments';
import { formatPeople, formatPercent } from '../lib/format';
import { CompartmentGlyph } from './CompartmentGlyph';

interface Props {
  state: SirState;
  population: number;
  summary: TrajectorySummary;
}

export function trendLabel(state: SirState, re: number): { text: string; tone: 'up' | 'down' | 'none' } {
  if (state.infectious < 0.5) return { text: 'No infections', tone: 'none' };
  if (re > 1.0005) return { text: 'Infections rising', tone: 'up' };
  if (re < 0.9995) return { text: 'Infections falling', tone: 'down' };
  return { text: 'At the peak', tone: 'none' };
}

/** Live compartment counts and model indicators at the current time. */
export function StatReadouts({ state, population, summary }: Props) {
  const re = effectiveReproductionNumber(summary.r0, state.susceptible, population);
  const trend = trendLabel(state, re);
  return (
    <div className="readouts">
      <dl className="readouts__compartments">
        {COMPARTMENTS.map((c) => (
          <div key={c.key} className={`readout readout--${c.letter.toLowerCase()}`}>
            <dt className="readout__label">
              <CompartmentGlyph compartment={c.key} size={12} />
              {c.label}
            </dt>
            <dd className="readout__value num">{formatPeople(state[c.key])}</dd>
            <dd className="readout__pct num faint">{formatPercent(state[c.key] / population, 1)}</dd>
          </div>
        ))}
      </dl>

      <dl className="readouts__metrics">
        <div className="metric">
          <dt>
            R<sub>e</sub> now
          </dt>
          <dd className="num">{re.toFixed(2)}</dd>
        </div>
        <div className="metric">
          <dt>Trend</dt>
          <dd className={`trend trend--${trend.tone}`}>
            <span aria-hidden="true">{trend.tone === 'up' ? '▲' : trend.tone === 'down' ? '▼' : '■'}</span> {trend.text}
          </dd>
        </div>
        <div className="metric">
          <dt>
            R<sub>0</sub>
          </dt>
          <dd className="num">{summary.r0.toFixed(1)}</dd>
        </div>
        <div className="metric">
          <dt>Threshold</dt>
          <dd className="num">{formatPercent(immunityThreshold(summary.r0))}</dd>
        </div>
        <div className="metric">
          <dt>Peak</dt>
          <dd className="num">
            {formatPeople(summary.peakInfectious)}
            <span className="faint"> · day {Math.round(summary.peakTime)}</span>
          </dd>
        </div>
        <div className="metric">
          <dt>Infected in run</dt>
          <dd className="num">{formatPeople(summary.totalNewInfections)}</dd>
        </div>
      </dl>
    </div>
  );
}
