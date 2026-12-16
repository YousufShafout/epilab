import type { SirState } from '../model';
import { COMPARTMENTS } from '../lib/compartments';
import { CompartmentGlyph } from '../components/CompartmentGlyph';

interface Props {
  state: SirState;
  population: number;
  label?: string;
}

/** A single horizontal 100 % bar showing the current split between S, I and R. */
export function StateBar({ state, population, label = 'Current population state' }: Props) {
  const parts = COMPARTMENTS.map((c) => ({ c, frac: population > 0 ? state[c.key] / population : 0 }));
  const text = parts.map((p) => `${p.c.label} ${(p.frac * 100).toFixed(1)}%`).join(', ');
  return (
    <div className="state-bar">
      <div className="state-bar__track" role="img" aria-label={`${label}: ${text}`}>
        {parts.map(({ c, frac }) => (
          <div
            key={c.key}
            className={`state-bar__seg state-bar__seg--${c.letter.toLowerCase()}`}
            style={{ flexBasis: `${frac * 100}%` }}
          />
        ))}
      </div>
      <div className="state-bar__legend" aria-hidden="true">
        {parts.map(({ c, frac }) => (
          <span key={c.key} className="state-bar__item">
            <CompartmentGlyph compartment={c.key} size={10} />
            <span className="faint">{c.letter}</span>
            <span className="num">{(frac * 100).toFixed(1)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}
