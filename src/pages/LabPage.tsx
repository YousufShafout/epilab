import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_SCENARIO, getPreset, type ScenarioConfig } from '../model';
import { useSimulation } from '../state/useSimulation';
import { ScenarioControls } from '../components/ScenarioControls';
import { TransportBar } from '../components/TransportBar';
import { StatReadouts } from '../components/StatReadouts';
import { PopulationCanvas } from '../components/population/PopulationCanvas';
import { CompartmentGlyph } from '../components/CompartmentGlyph';
import { ProportionChart, StateBar, TimeSeriesChart, compartmentSeries } from '../charts';
import { COMPARTMENTS, type CompartmentKey } from '../lib/compartments';
import { Link, ROUTES } from '../lib/router';
import { formatPeople } from '../lib/format';

const DOTS = 500;

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA' ||
    tag === 'BUTTON' ||
    el.isContentEditable ||
    el.getAttribute('role') === 'slider'
  );
}

export function LabPage() {
  const [config, setConfig] = useState<ScenarioConfig>(DEFAULT_SCENARIO);
  const sim = useSimulation(config);
  const { trajectory, summary, playback, current, dispatch } = sim;
  const population = trajectory.parameters.population;
  const preset = getPreset(config.presetId);
  const [visible, setVisible] = useState<Record<CompartmentKey, boolean>>({
    susceptible: true,
    infectious: true,
    recovered: true,
  });

  const series = useMemo(
    () => compartmentSeries(trajectory, COMPARTMENTS.filter((c) => visible[c.key]).map((c) => c.key)),
    [trajectory, visible],
  );

  // Keyboard shortcuts: Space = play/pause, ←/→ = step one day (when focus is not in a control).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      if (e.key === ' ') {
        e.preventDefault();
        dispatch({ type: 'toggle' });
      } else if (e.key === 'ArrowRight') {
        dispatch({ type: 'step', days: 1 });
      } else if (e.key === 'ArrowLeft') {
        dispatch({ type: 'step', days: -1 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  const seek = (t: number) => dispatch({ type: 'seek', time: t });
  const day = Math.floor(playback.time);
  const announce = playback.playing
    ? ''
    : `Day ${day}: ${formatPeople(current.susceptible)} susceptible, ${formatPeople(
        current.infectious,
      )} infectious, ${formatPeople(current.recovered)} recovered.`;

  return (
    <div className="container lab">
      <header className="page-head lab-head">
        <p className="eyebrow">Simulation laboratory · fictional population of {formatPeople(population)}</p>
        <div className="lab-head__row">
          <h1>Laboratory</h1>
          <div className="cluster lab-head__chips" aria-label="Scenario summary">
            <span className="chip">
              {preset.shortName}
            </span>
            <span className="chip">
              R₀ <strong>{summary.r0.toFixed(1)}</strong>
            </span>
            <span className="chip">
              immunity <strong>{Math.round(config.startingImmunity * 100)}%</strong>
            </span>
            <span className="chip">
              I₀ <strong>{config.initialInfectious}</strong>
            </span>
          </div>
        </div>
      </header>

      <div className="lab-grid">
        <section className="panel lab-controls" aria-labelledby="controls-title">
          <div className="panel__head">
            <h2 id="controls-title" className="panel__title">
              Scenario
            </h2>
            <button
              type="button"
              className="btn btn--ghost small lab-reset"
              onClick={() => {
                setConfig(DEFAULT_SCENARIO);
                dispatch({ type: 'restart' });
              }}
            >
              Reset
            </button>
          </div>
          <div className="panel__body">
            <ScenarioControls config={config} onChange={setConfig} />
          </div>
        </section>

        <section className="panel lab-stage" aria-labelledby="stage-title">
          <div className="panel__head">
            <h2 id="stage-title" className="panel__title">
              Population
            </h2>
            <span className="lab-stage__day num" aria-hidden="true">
              Day {day}
            </span>
          </div>
          <div className="lab-stage__canvas">
            <PopulationCanvas
              state={current}
              immuneAtStart={trajectory.recovered[0] ?? 0}
              population={population}
              dots={DOTS}
            />
          </div>
          <div className="lab-stage__foot">
            <ul className="glyph-legend" aria-label="Symbol key">
              <li>
                <CompartmentGlyph compartment="susceptible" /> Susceptible
              </li>
              <li>
                <CompartmentGlyph compartment="infectious" /> Infectious
              </li>
              <li>
                <CompartmentGlyph compartment="recovered" /> Recovered
              </li>
              <li>
                <CompartmentGlyph compartment="recovered" immuneAtStart /> Immune at start
              </li>
            </ul>
            <p className="field__hint">
              Each symbol ≈ {population / DOTS} people. Positions are illustrative: the model has no geography or
              contact network.
            </p>
          </div>
        </section>

        <section className="panel lab-readouts" aria-labelledby="readouts-title">
          <div className="panel__head">
            <h2 id="readouts-title" className="panel__title">
              Live readout
            </h2>
            <span className="faint small num">day {day}</span>
          </div>
          <div className="panel__body stack">
            <StatReadouts state={current} population={population} summary={summary} />
            <StateBar state={current} population={population} />
          </div>
        </section>

        <div className="panel lab-transport">
          <TransportBar playback={playback} dispatch={dispatch} />
          <p className="transport__hint faint small">
            Shortcuts: <kbd>Space</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> step one day · drag on a chart to scrub
          </p>
        </div>
      </div>

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announce}
      </div>

      <section className="lab-charts" aria-label="Charts">
        <div className="panel lab-chart">
          <div className="panel__head">
            <h2 className="panel__title">Compartments over time</h2>
            <fieldset className="series-toggles">
              <legend className="visually-hidden">Show series</legend>
              {COMPARTMENTS.map((c) => (
                <label key={c.key} className="series-toggle">
                  <input
                    type="checkbox"
                    checked={visible[c.key]}
                    onChange={(e) => setVisible((v) => ({ ...v, [c.key]: e.target.checked }))}
                  />
                  <CompartmentGlyph compartment={c.key} size={10} />
                  <span>{c.letter}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <div className="panel__body">
            <TimeSeriesChart
              title="Susceptible, infectious and recovered people over time"
              description="Faded lines show the rest of the run. The bright portion has been played."
              time={trajectory.time}
              series={series}
              yMax={population}
              yLabel="People"
              cursorTime={playback.time}
              revealUpTo={playback.time}
              onSeek={seek}
              markers={
                summary.growsInitially ? [{ time: summary.peakTime, label: `peak · day ${Math.round(summary.peakTime)}` }] : []
              }
              height={320}
            />
          </div>
        </div>
        <div className="panel lab-chart">
          <div className="panel__head">
            <h2 className="panel__title">Relative proportions</h2>
          </div>
          <div className="panel__body">
            <ProportionChart trajectory={trajectory} cursorTime={playback.time} onSeek={seek} height={320} />
          </div>
        </div>
      </section>

      <nav className="next-steps" aria-label="Continue exploring">
        <Link to={ROUTES.compare} className="next-step">
          <span className="eyebrow">Next</span>
          <span className="next-step__title">Compare two scenarios side by side →</span>
        </Link>
        <Link to={ROUTES.learn} className="next-step">
          <span className="eyebrow">Guided</span>
          <span className="next-step__title">Why does the curve rise and fall? →</span>
        </Link>
        <Link to={ROUTES.methods} className="next-step">
          <span className="eyebrow">Under the hood</span>
          <span className="next-step__title">The equations and their limits →</span>
        </Link>
      </nav>
    </div>
  );
}
