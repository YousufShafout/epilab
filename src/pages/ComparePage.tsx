import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  getPreset,
  immunityThreshold,
  lastTime,
  simulate,
  stateAtTime,
  summarize,
  toParameters,
  type ScenarioConfig,
  type Trajectory,
  type TrajectorySummary,
} from '../model';
import { initialPlayback, playbackReducer } from '../state/playback';
import { useAnimationFrame } from '../lib/hooks';
import { COMPARTMENTS, type CompartmentKey } from '../lib/compartments';
import { formatPeople, formatPercent } from '../lib/format';
import { Link, ROUTES } from '../lib/router';
import { ScenarioControls } from '../components/ScenarioControls';
import { TransportBar } from '../components/TransportBar';
import { PopulationCanvas } from '../components/population/PopulationCanvas';
import { CompartmentGlyph } from '../components/CompartmentGlyph';
import { StateBar, TimeSeriesChart, type ChartSeries } from '../charts';
import { COMPARISON_CAVEAT, QUICK_COMPARISONS, explainComparison } from '../content/compare';

const SCENARIO_STYLE = {
  A: { color: '#f3ead7', dash: '', label: 'Scenario A' },
  B: { color: '#b9a3ff', dash: '8 5', label: 'Scenario B' },
} as const;

interface Run {
  key: 'A' | 'B';
  config: ScenarioConfig;
  trajectory: Trajectory;
  summary: TrajectorySummary;
}

function useRun(key: 'A' | 'B', config: ScenarioConfig, duration: number): Run {
  const trajectory = useMemo(() => simulate(toParameters(config, duration)), [config, duration]);
  const summary = useMemo(() => summarize(trajectory), [trajectory]);
  return { key, config, trajectory, summary };
}

export function ComparePage() {
  const [configA, setA] = useState<ScenarioConfig>(QUICK_COMPARISONS[0]!.a);
  const [configB, setB] = useState<ScenarioConfig>(QUICK_COMPARISONS[0]!.b);
  const [metric, setMetric] = useState<CompartmentKey>('infectious');

  // Both runs share one time axis so they can be overlaid and played together.
  const duration = Math.max(getPreset(configA.presetId).durationDays, getPreset(configB.presetId).durationDays);
  const a = useRun('A', configA, duration);
  const b = useRun('B', configB, duration);

  const [playback, dispatch] = useReducer(playbackReducer, lastTime(a.trajectory), initialPlayback);
  const tick = useCallback((s: number) => dispatch({ type: 'tick', seconds: s }), []);
  useAnimationFrame(tick, playback.playing);
  const runLength = lastTime(a.trajectory);
  useEffect(() => dispatch({ type: 'setDuration', duration: runLength }), [runLength]);

  const metricStyle = COMPARTMENTS.find((c) => c.key === metric)!;
  const series: ChartSeries[] = [a, b].map((r) => ({
    id: r.key,
    label: `${SCENARIO_STYLE[r.key].label} · ${metricStyle.label.toLowerCase()}`,
    color: SCENARIO_STYLE[r.key].color,
    dash: SCENARIO_STYLE[r.key].dash,
    values: r.trajectory[metric],
    strokeWidth: 2.25,
  }));

  const named = (r: Run) => ({
    name: SCENARIO_STYLE[r.key].label,
    config: r.config,
    summary: r.summary,
    immuneAtStart: r.trajectory.recovered[0] ?? 0,
  });
  const explanation = explainComparison(named(a), named(b));
  const activeQuick = QUICK_COMPARISONS.find(
    (q) => JSON.stringify(q.a) === JSON.stringify(configA) && JSON.stringify(q.b) === JSON.stringify(configB),
  );

  const rows: Array<{ label: string; a: string; b: string; diff?: string }> = [
    { label: 'Preset', a: getPreset(a.config.presetId).shortName, b: getPreset(b.config.presetId).shortName },
    { label: 'R₀ (β / γ)', a: a.summary.r0.toFixed(1), b: b.summary.r0.toFixed(1) },
    {
      label: 'Starting immunity',
      a: formatPercent(a.config.startingImmunity),
      b: formatPercent(b.config.startingImmunity),
    },
    {
      label: 'Immunity threshold (1 − 1/R₀)',
      a: formatPercent(immunityThreshold(a.summary.r0)),
      b: formatPercent(immunityThreshold(b.summary.r0)),
    },
    {
      label: 'Rₑ on day 0',
      a: a.summary.initialEffectiveR.toFixed(2),
      b: b.summary.initialEffectiveR.toFixed(2),
    },
    {
      label: 'Infections grow at first?',
      a: a.summary.growsInitially ? 'Yes' : 'No',
      b: b.summary.growsInitially ? 'Yes' : 'No',
    },
    {
      label: 'Peak infectious (people)',
      a: formatPeople(a.summary.peakInfectious),
      b: formatPeople(b.summary.peakInfectious),
      diff: signed(b.summary.peakInfectious - a.summary.peakInfectious),
    },
    {
      label: 'Day of peak',
      a: peakDay(a.summary),
      b: peakDay(b.summary),
    },
    {
      label: 'Infected during run',
      a: formatPeople(a.summary.totalNewInfections),
      b: formatPeople(b.summary.totalNewInfections),
      diff: signed(b.summary.totalNewInfections - a.summary.totalNewInfections),
    },
    {
      label: 'Share of initially susceptible infected',
      a: formatPercent(a.summary.attackRate),
      b: formatPercent(b.summary.attackRate),
    },
    {
      label: 'Still susceptible at end',
      a: formatPeople(a.summary.finalSusceptible),
      b: formatPeople(b.summary.finalSusceptible),
      diff: signed(b.summary.finalSusceptible - a.summary.finalSusceptible),
    },
  ];

  return (
    <div className="container compare">
      <header className="page-head">
        <p className="eyebrow">Scenario comparison laboratory</p>
        <h1>Compare two hypothetical scenarios</h1>
        <p className="lede">
          Run two fictional classroom scenarios on the same clock. Change the starting immunity or the preset, and see
          how the curves, the numbers and the explanation respond.
        </p>
        <div className="cluster quick-compare" role="group" aria-label="Quick comparisons">
          <span className="faint small">Try:</span>
          {QUICK_COMPARISONS.map((q) => (
            <button
              key={q.id}
              type="button"
              className="btn small"
              aria-pressed={activeQuick?.id === q.id}
              onClick={() => {
                setA(q.a);
                setB(q.b);
                dispatch({ type: 'restart' });
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
      </header>

      <div className="compare-grid">
        {[a, b].map((run) => {
          const st = stateAtTime(run.trajectory, playback.time);
          const style = SCENARIO_STYLE[run.key];
          return (
            <section key={run.key} className="panel compare-card" aria-labelledby={`scn-${run.key}`}>
              <div className="panel__head">
                <h2 id={`scn-${run.key}`} className="panel__title compare-card__title">
                  <svg width="26" height="10" aria-hidden="true">
                    <line
                      x1="1"
                      y1="5"
                      x2="25"
                      y2="5"
                      stroke={style.color}
                      strokeWidth="2.5"
                      strokeDasharray={style.dash || undefined}
                    />
                  </svg>
                  {style.label}
                </h2>
                <span className="small faint num">{getPreset(run.config.presetId).shortName}</span>
              </div>
              <div className="compare-card__body">
                <div className="compare-card__controls">
                  <ScenarioControls
                    config={run.config}
                    onChange={run.key === 'A' ? setA : setB}
                    name={style.label}
                    showDescription={false}
                  />
                </div>
                <div className="compare-card__viz">
                  <div className="compare-card__canvas">
                    <PopulationCanvas
                      state={st}
                      immuneAtStart={run.trajectory.recovered[0] ?? 0}
                      population={run.trajectory.parameters.population}
                      dots={300}
                      seed={run.key === 'A' ? 11 : 23}
                    />
                  </div>
                  <dl className="compare-card__counts">
                    {COMPARTMENTS.map((c) => (
                      <div key={c.key}>
                        <dt>
                          <CompartmentGlyph compartment={c.key} size={10} /> {c.letter}
                        </dt>
                        <dd className="num">{formatPeople(st[c.key])}</dd>
                      </div>
                    ))}
                  </dl>
                  <StateBar state={st} population={run.trajectory.parameters.population} label={`${style.label} state`} />
                </div>
              </div>
            </section>
          );
        })}

        <div className="panel compare-transport">
          <TransportBar playback={playback} dispatch={dispatch} />
        </div>
      </div>

      <section className="panel compare-chart" aria-labelledby="overlay-title">
        <div className="panel__head">
          <h2 id="overlay-title" className="panel__title">
            Overlaid time series
          </h2>
          <fieldset className="segmented">
            <legend className="visually-hidden">Compartment to compare</legend>
            {COMPARTMENTS.map((c) => (
              <label key={c.key} className="segmented__option">
                <input
                  type="radio"
                  name="compare-metric"
                  value={c.key}
                  checked={metric === c.key}
                  onChange={() => setMetric(c.key)}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <div className="panel__body">
          <TimeSeriesChart
            title={`${metricStyle.label} people over time: Scenario A (solid) vs Scenario B (dashed)`}
            time={a.trajectory.time}
            series={series}
            yMax={a.trajectory.parameters.population}
            yLabel="People"
            cursorTime={playback.time}
            onSeek={(t) => dispatch({ type: 'seek', time: t })}
            height={340}
          />
        </div>
      </section>

      <div className="compare-analysis">
        <section className="panel" aria-labelledby="summary-title">
          <div className="panel__head">
            <h2 id="summary-title" className="panel__title">
              Statistical summary
            </h2>
            <span className="small faint">whole run · {duration} days</span>
          </div>
          <div className="table-scroll">
            <table className="data-table compare-table">
              <thead>
                <tr>
                  <th scope="col">Measure</th>
                  <th scope="col" className="num">
                    A
                  </th>
                  <th scope="col" className="num">
                    B
                  </th>
                  <th scope="col" className="num">
                    B − A
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td className="num">{r.a}</td>
                    <td className="num">{r.b}</td>
                    <td className="num faint">{r.diff ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="explain-title">
          <div className="panel__head">
            <h2 id="explain-title" className="panel__title">
              What the model shows
            </h2>
          </div>
          <div className="panel__body stack">
            <ul className="explain-list" aria-live="polite">
              {explanation.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="callout callout--warn">
              <strong>Within the model only.</strong> {COMPARISON_CAVEAT}
            </p>
            <p className="small muted">
              Why does immunity have this effect? The <Link to={ROUTES.learn}>guided lesson</Link> walks through it,
              and <Link to={ROUTES.methods}>Methods</Link> derives the threshold.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function signed(x: number): string {
  const r = Math.round(x);
  if (r === 0) return '0';
  return `${r > 0 ? '+' : '−'}${formatPeople(Math.abs(r))}`;
}

function peakDay(s: TrajectorySummary): string {
  return s.growsInitially ? `day ${Math.round(s.peakTime)}` : 'day 0 (no growth)';
}
