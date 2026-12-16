import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  effectiveReproductionNumber,
  immunityThreshold,
  stateAtTime,
  summarize,
  simulate,
  toParameters,
  type ScenarioConfig,
} from '../model';
import { StateBar, TimeSeriesChart, compartmentSeries, type ChartSeries } from '../charts';
import { COMPARTMENTS, COMPARTMENT_BY_KEY, type CompartmentKey } from '../lib/compartments';
import { CompartmentGlyph } from '../components/CompartmentGlyph';
import { Link, ROUTES } from '../lib/router';
import { formatPeople, formatPercent } from '../lib/format';
import {
  ASSUMPTIONS,
  CHAPTERS,
  COMPARTMENT_INFO,
  CONTRAST,
  PREDICT_CURVE,
  PREDICT_CURVE_AFTER,
  PREDICT_IMMUNITY,
  QUIZ,
  type Prediction,
} from '../content/learn';
import '../styles/learn.css';

const DURATION = 160;
const MAX_DAY = 140;
const POPULATION = 1000;

function useScenario(startingImmunity: number) {
  return useMemo(() => {
    const config: ScenarioConfig = { presetId: 'moderate', startingImmunity, initialInfectious: 5 };
    const trajectory = simulate(toParameters(config, DURATION));
    return { trajectory, summary: summarize(trajectory) };
  }, [startingImmunity]);
}

function niceMax(v: number): number {
  return Math.max(50, Math.ceil((v * 1.1) / 50) * 50);
}

function rangeStyle(fraction: number): CSSProperties {
  return { ['--pct' as string]: `${(fraction * 100).toFixed(1)}%` };
}

/* ---------- Chapter 1 ---------- */

function FlowDiagram({ selected }: { selected: CompartmentKey }) {
  const boxes: { key: CompartmentKey; x: number }[] = [
    { key: 'susceptible', x: 10 },
    { key: 'infectious', x: 250 },
    { key: 'recovered', x: 490 },
  ];
  return (
    <svg
      className="learn-flow"
      viewBox="0 0 640 140"
      role="img"
      aria-label="Flow diagram: Susceptible to Infectious at rate beta times S times I over N, then Infectious to Recovered at rate gamma times I."
    >
      <defs>
        <marker id="learn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--text-muted)" />
        </marker>
      </defs>
      {boxes.map(({ key, x }) => {
        const c = COMPARTMENT_BY_KEY[key];
        const on = key === selected;
        return (
          <g key={key}>
            <rect
              x={x}
              y={30}
              width={140}
              height={64}
              rx={4}
              fill="var(--surface-2)"
              stroke={on ? 'var(--ivory)' : 'var(--line-strong)'}
              strokeWidth={on ? 2 : 1}
            />
            {c.shape === 'ring' && <circle cx={x + 28} cy={62} r={8} fill="none" stroke={c.color} strokeWidth={2.5} />}
            {c.shape === 'diamond' && <path d={`M${x + 28} 53 L${x + 37} 62 L${x + 28} 71 L${x + 19} 62 Z`} fill={c.color} />}
            {c.shape === 'square' && <rect x={x + 20} y={54} width={16} height={16} rx={2} fill={c.color} />}
            <text x={x + 52} y={58} fill="var(--text)" fontFamily="var(--font-serif)" fontSize="20">
              {c.letter}
            </text>
            <text x={x + 52} y={78} fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="11">
              {c.label.toUpperCase()}
            </text>
          </g>
        );
      })}
      <line x1={152} y1={62} x2={246} y2={62} stroke="var(--text-muted)" strokeWidth={1.5} markerEnd="url(#learn-arrow)" />
      <line x1={392} y1={62} x2={486} y2={62} stroke="var(--text-muted)" strokeWidth={1.5} markerEnd="url(#learn-arrow)" />
      <text x={199} y={50} textAnchor="middle" fill="var(--text)" fontFamily="var(--font-mono)" fontSize="12">
        β·S·I/N
      </text>
      <text x={439} y={50} textAnchor="middle" fill="var(--text)" fontFamily="var(--font-mono)" fontSize="12">
        γ·I
      </text>
      <text x={199} y={86} textAnchor="middle" fill="var(--text-faint)" fontFamily="var(--font-mono)" fontSize="10">
        infection
      </text>
      <text x={439} y={86} textAnchor="middle" fill="var(--text-faint)" fontFamily="var(--font-mono)" fontSize="10">
        recovery
      </text>
    </svg>
  );
}

function CompartmentsChapter() {
  const [selected, setSelected] = useState<CompartmentKey>('susceptible');
  const info = COMPARTMENT_INFO.find((c) => c.key === selected) ?? COMPARTMENT_INFO[0]!;
  const style = COMPARTMENT_BY_KEY[selected];
  return (
    <div className="stack">
      <p className="lede">
        This model sorts a fictional town of 1,000 people into three groups, called compartments. Everyone is in exactly one
        at any moment.
      </p>
      <ul className="learn-compartments">
        {COMPARTMENT_INFO.map((c) => {
          const s = COMPARTMENT_BY_KEY[c.key];
          return (
            <li key={c.key}>
              <CompartmentGlyph compartment={c.key} size={14} />
              <span>
                <strong>
                  {s.letter} · {s.label}
                </strong>
                <span className="muted"> {c.oneLine}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <FlowDiagram selected={selected} />
      <div role="group" aria-label="Choose a compartment to inspect" className="cluster">
        {COMPARTMENTS.map((c) => (
          <button
            key={c.key}
            type="button"
            className="btn learn-pick"
            aria-pressed={selected === c.key}
            onClick={() => setSelected(c.key)}
          >
            <CompartmentGlyph compartment={c.key} size={12} />
            {c.letter} · {c.label}
          </button>
        ))}
      </div>
      <div className="callout learn-detail" aria-live="polite">
        <p>
          <strong>{style.label}.</strong> {info.definition}
        </p>
        <dl className="learn-inout">
          <div>
            <dt className="eyebrow">Moves in</dt>
            <dd>{info.inflow}</dd>
          </div>
          <div>
            <dt className="eyebrow">Moves out</dt>
            <dd>{info.outflow}</dd>
          </div>
        </dl>
      </div>
      <p className="small muted">
        β is the transmission rate and γ the recovery rate (both per day); N is the population size. Their ratio R₀ = β/γ
        is the basic reproduction number.
      </p>
    </div>
  );
}

/* ---------- Prediction card ---------- */

function PredictionCard({
  prediction,
  onAnswered,
  answered,
  children,
}: {
  prediction: Prediction;
  answered: string | null;
  onAnswered: (id: string) => void;
  children?: ReactNode;
}) {
  const [choice, setChoice] = useState<string>('');
  const name = useId();
  const locked = answered !== null;
  const picked = prediction.options.find((o) => o.id === (answered ?? ''));
  return (
    <div className="stack">
      <fieldset className="learn-fieldset" disabled={locked}>
        <legend className="learn-question">{prediction.question}</legend>
        <div className="learn-options">
          {prediction.options.map((o) => (
            <label key={o.id} className="learn-option">
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={(locked ? answered : choice) === o.id}
                onChange={() => setChoice(o.id)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!locked && (
        <div>
          <button type="button" className="btn btn--primary" disabled={!choice} onClick={() => onAnswered(choice)}>
            Lock in my prediction
          </button>
        </div>
      )}
      <div aria-live="polite" className="learn-feedback-region">
        {picked && (
          <p className={`callout learn-feedback ${picked.correct ? 'is-correct' : 'is-wrong'}`}>
            <strong>{picked.correct ? 'Correct.' : 'Not quite.'}</strong> {picked.feedback}
          </p>
        )}
      </div>
      {locked && children}
    </div>
  );
}

/* ---------- Chapter 2 ---------- */

function PredictChapter() {
  const [answer, setAnswer] = useState<string | null>(null);
  const { trajectory, summary } = useScenario(0);
  const series = useMemo(() => compartmentSeries(trajectory, ['infectious']), [trajectory]);
  return (
    <div className="stack">
      <p className="lede">
        Imagine a fictional town of 1,000 people. Five are infectious, nobody is immune, and the scenario has R₀ = 2.5
        (Scenario B). Before you see any chart, make a prediction.
      </p>
      <PredictionCard prediction={PREDICT_CURVE} answered={answer} onAnswered={setAnswer}>
        <TimeSeriesChart
          title="Infectious people over time (R₀ = 2.5, nobody immune at the start)"
          description="Fictional town of 1,000 people in a simplified SIR model."
          time={trajectory.time}
          series={series}
          yMax={niceMax(summary.peakInfectious)}
          yLabel="Infectious people"
          markers={[{ time: summary.peakTime, label: `peak · day ${Math.round(summary.peakTime)}` }]}
          height={280}
          tableEvery={20}
        />
        <p className="callout">
          In this model the peak is about {formatPeople(summary.peakInfectious)} infectious people around day{' '}
          {Math.round(summary.peakTime)}, and about {formatPercent(summary.attackRate)} of the town is infected overall,
          not 100%. {PREDICT_CURVE_AFTER}
        </p>
      </PredictionCard>
    </div>
  );
}

/* ---------- Chapter 3 ---------- */

function RiseFallChapter() {
  const { trajectory, summary } = useScenario(0);
  const [day, setDay] = useState(0);
  const r0 = summary.r0;
  const state = stateAtTime(trajectory, day);
  const re = effectiveReproductionNumber(r0, state.susceptible, POPULATION);
  const peakDay = Math.round(summary.peakTime);

  const iSeries = useMemo(() => compartmentSeries(trajectory, ['infectious']), [trajectory]);
  const reSeries = useMemo<ChartSeries[]>(
    () => [
      {
        id: 're',
        label: 'Rₑ',
        color: 'var(--ivory)',
        dash: '',
        strokeWidth: 2.5,
        values: trajectory.susceptible.map((s) => effectiveReproductionNumber(r0, s, POPULATION)),
      },
    ],
    [trajectory, r0],
  );
  const peakMarker = useMemo(() => [{ time: summary.peakTime, label: `peak · day ${peakDay}` }], [summary.peakTime, peakDay]);
  const refLines = useMemo(() => [{ value: 1, label: 'Rₑ = 1' }], []);

  const near = Math.abs(re - 1) < 0.02;
  const verdict = near
    ? 'Rₑ ≈ 1 → infections have stopped growing: this is the peak'
    : re > 1
      ? `Rₑ = ${re.toFixed(2)} > 1 → infections rising`
      : `Rₑ = ${re.toFixed(2)} < 1 → infections falling`;

  return (
    <div className="stack">
      <div className="prose">
        <p>
          Each infectious person passes the infection to R₀ people in a fully susceptible town. As people leave S, fewer of
          their contacts are still susceptible, so the effective number falls:
        </p>
        <p className="learn-equation num">Rₑ = R₀ · S / N</p>
        <p>
          While Rₑ is above 1, I grows. Once Rₑ drops below 1, I shrinks. So the peak occurs exactly when Rₑ = 1, which
          means S/N = 1/R₀. Here that is 40% of the town still susceptible.
        </p>
      </div>

      <div className="field learn-slider">
        <label className="field__label" htmlFor="learn-day">
          <span>Day</span>
          <span className="field__value">{day}</span>
        </label>
        <input
          id="learn-day"
          type="range"
          min={0}
          max={MAX_DAY}
          step={1}
          value={day}
          style={rangeStyle(day / MAX_DAY)}
          aria-valuetext={`Day ${day}`}
          onChange={(e) => setDay(Number(e.target.value))}
        />
        <div className="cluster">
          <button type="button" className="btn btn--ghost small" onClick={() => setDay(peakDay)}>
            Jump to the peak (day {peakDay})
          </button>
        </div>
      </div>

      <p className="callout learn-readout num" aria-live="polite" aria-atomic="true">
        Day {day} · {verdict}
      </p>

      <StateBar state={state} population={POPULATION} label={`Day ${day} population state`} />

      <div className="learn-charts">
        <TimeSeriesChart
          title="Infectious people, I(t)"
          time={trajectory.time}
          series={iSeries}
          yMax={niceMax(summary.peakInfectious)}
          yLabel="Infectious people"
          cursorTime={day}
          onSeek={(t) => setDay(Math.min(MAX_DAY, Math.max(0, Math.round(t))))}
          markers={peakMarker}
          height={240}
          tableEvery={20}
        />
        <TimeSeriesChart
          title="Effective reproduction number, Rₑ(t)"
          time={trajectory.time}
          series={reSeries}
          yMax={3}
          yLabel="Rₑ"
          cursorTime={day}
          onSeek={(t) => setDay(Math.min(MAX_DAY, Math.max(0, Math.round(t))))}
          markers={peakMarker}
          referenceLines={refLines}
          formatValue={(v) => v.toFixed(2)}
          height={240}
          tableEvery={20}
        />
      </div>
      <p className="small muted">
        Drag on either chart or use the slider. The dashed line at Rₑ = 1 is crossed on the day I peaks (day {peakDay} in
        this simplified model).
      </p>
    </div>
  );
}

/* ---------- Chapter 4 ---------- */

function ImmunityChapter() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [pct, setPct] = useState(30);
  const baseline = useScenario(0);
  const current = useScenario(pct / 100);
  const threshold = immunityThreshold(baseline.summary.r0);

  const series = useMemo<ChartSeries[]>(
    () => [
      {
        id: 'baseline',
        label: 'No starting immunity (baseline)',
        color: 'var(--text-faint)',
        dash: '2 4',
        strokeWidth: 1.8,
        values: baseline.trajectory.infectious,
      },
      {
        id: 'current',
        label: `${pct}% starting immunity`,
        color: COMPARTMENT_BY_KEY.infectious.color,
        dash: '',
        strokeWidth: 2.5,
        values: current.trajectory.infectious,
      },
    ],
    [baseline.trajectory, current.trajectory, pct],
  );

  const s = current.summary;
  const noGrowth = !s.growsInitially;

  return (
    <div className="stack">
      <p className="lede">
        Starting immunity means some people begin in R rather than S. In this simplified model that removes fuel from the
        outbreak.
      </p>
      <PredictionCard prediction={PREDICT_IMMUNITY} answered={answer} onAnswered={setAnswer}>
        <div className="field learn-slider">
          <label className="field__label" htmlFor="learn-immunity">
            <span>Starting immunity</span>
            <span className="field__value">{pct}%</span>
          </label>
          <input
            id="learn-immunity"
            type="range"
            min={0}
            max={95}
            step={1}
            value={pct}
            style={rangeStyle(pct / 95)}
            aria-valuetext={`${pct} percent starting immunity`}
            onChange={(e) => setPct(Number(e.target.value))}
          />
          <p className="field__hint">
            Threshold in this model: 1 − 1/R₀ = 1 − 1/{baseline.summary.r0.toFixed(1)} = {formatPercent(threshold)}.
          </p>
        </div>

        <TimeSeriesChart
          title="Infectious people: current immunity against baseline"
          description="The dotted line is the 0% immunity baseline; the solid line follows the slider."
          time={current.trajectory.time}
          series={series}
          yMax={niceMax(baseline.summary.peakInfectious)}
          yLabel="Infectious people"
          height={280}
          tableEvery={20}
        />

        <dl className="learn-stats num">
          <div>
            <dt className="eyebrow">Peak infectious</dt>
            <dd>
              {formatPeople(s.peakInfectious)}
              {noGrowth ? ' (at the start)' : ` · day ${Math.round(s.peakTime)}`}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Total infected</dt>
            <dd>{formatPeople(s.totalNewInfections)} people</dd>
          </div>
          <div>
            <dt className="eyebrow">Rₑ at the start</dt>
            <dd>{s.initialEffectiveR.toFixed(2)}</dd>
          </div>
        </dl>
        <p className="callout" aria-live="polite">
          {noGrowth
            ? `At ${pct}% immunity, Rₑ starts at ${s.initialEffectiveR.toFixed(2)}, which is not above 1, so in this simplified model infections never grow.`
            : `At ${pct}% immunity, Rₑ starts at ${s.initialEffectiveR.toFixed(2)}, above 1, so infections grow first. The peak is lower and later than with no immunity.`}
        </p>
      </PredictionCard>
    </div>
  );
}

/* ---------- Chapter 5 ---------- */

function LimitsChapter() {
  return (
    <div className="stack">
      <p className="lede">
        A model is a deliberate simplification. These assumptions are what make the maths clear, and also what keep this
        model from describing real events.
      </p>
      <ul className="learn-assumptions">
        {ASSUMPTIONS.map((a) => (
          <li key={a.title}>
            <strong>{a.title}.</strong> <span className="muted">{a.detail}</span>
          </li>
        ))}
      </ul>
      <div className="learn-contrast">
        {(['educational', 'real'] as const).map((k) => (
          <section key={k} className="learn-contrast__col" aria-labelledby={`contrast-${k}`}>
            <h3 id={`contrast-${k}`} className="eyebrow">
              {CONTRAST[k].heading}
            </h3>
            <ul>
              {CONTRAST[k].points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="callout">
        EpiLab is for building intuition about mechanisms. It must not be used to predict real outbreaks or to make
        health decisions. See the <Link to={ROUTES.methods}>Methods page</Link> for the equations and the numerical
        details.
      </p>
    </div>
  );
}

/* ---------- Chapter 6 ---------- */

function QuizChapter() {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const uid = useId();

  const checkedCount = QUIZ.filter((q) => checked[q.id]).length;
  const score = QUIZ.filter((q) => checked[q.id] && q.options.find((o) => o.id === picked[q.id])?.correct).length;
  const done = checkedCount === QUIZ.length;

  const reset = () => {
    setPicked({});
    setChecked({});
  };

  return (
    <div className="stack">
      <p className="lede">Five quick questions about the simplified model. Choose an answer, then check it.</p>
      {QUIZ.map((q, qi) => {
        const isChecked = !!checked[q.id];
        const sel = q.options.find((o) => o.id === picked[q.id]);
        return (
          <fieldset key={q.id} className="learn-fieldset learn-quiz-q" disabled={isChecked}>
            <legend className="learn-question">
              <span className="eyebrow">Question {qi + 1} of {QUIZ.length}</span>
              <br />
              {q.question}
            </legend>
            <div className="learn-options">
              {q.options.map((o) => (
                <label key={o.id} className="learn-option">
                  <input
                    type="radio"
                    name={`${uid}-${q.id}`}
                    value={o.id}
                    checked={picked[q.id] === o.id}
                    onChange={() => setPicked((p) => ({ ...p, [q.id]: o.id }))}
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
            {!isChecked && (
              <button
                type="button"
                className="btn"
                disabled={!sel}
                onClick={() => setChecked((c) => ({ ...c, [q.id]: true }))}
              >
                Check answer
              </button>
            )}
            <div aria-live="polite">
              {isChecked && sel && (
                <p className={`callout learn-feedback ${sel.correct ? 'is-correct' : 'is-wrong'}`}>
                  <strong>{sel.correct ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}
                </p>
              )}
            </div>
          </fieldset>
        );
      })}
      <div aria-live="polite" className="learn-score">
        {done && (
          <p className="callout">
            <strong>
              Score: {score} of {QUIZ.length}.
            </strong>{' '}
            {score === QUIZ.length
              ? 'Every answer was right. Try the Laboratory to test these ideas with your own settings.'
              : 'Review the explanations above, or go back to an earlier step and try again.'}
          </p>
        )}
      </div>
      {checkedCount > 0 && (
        <div className="cluster">
          <button type="button" className="btn btn--ghost" onClick={reset}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Page ---------- */

const CHAPTER_VIEWS: readonly (() => ReactNode)[] = [
  () => <CompartmentsChapter />,
  () => <PredictChapter />,
  () => <RiseFallChapter />,
  () => <ImmunityChapter />,
  () => <LimitsChapter />,
  () => <QuizChapter />,
];

export function LearnPage() {
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState<ReadonlySet<number>>(() => new Set([0]));
  useEffect(() => setVisited((v) => (v.has(step) ? v : new Set(v).add(step))), [step]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const chapter = CHAPTERS[step]!;
  const last = step === CHAPTERS.length - 1;
  const progress = ((step + 1) / CHAPTERS.length) * 100;

  return (
    <div className="container learn">
      <header className="page-head">
        <p className="eyebrow">Guided mode · fictional population of 1,000</p>
        <h1>Learn</h1>
        <p className="lede">Six short steps on how a simplified epidemic model behaves. Predict first, then look.</p>
      </header>

      <div className="learn-layout">
        <nav className="learn-steps panel" aria-label="Chapters">
          <p className="eyebrow learn-steps__count">
            Step {step + 1} of {CHAPTERS.length}
          </p>
          <div className="learn-progress" aria-hidden="true">
            <div className="learn-progress__bar" style={{ width: `${progress}%` }} />
          </div>
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="learn-step"
                  aria-current={i === step ? 'step' : undefined}
                  data-done={i !== step && visited.has(i) ? 'true' : undefined}
                  onClick={() => setStep(i)}
                >
                  <span className="learn-step__num num" aria-hidden="true">
                    {i !== step && visited.has(i) ? '✓' : i + 1}
                  </span>
                  <span>
                    {c.title}
                    {i !== step && visited.has(i) && <span className="visually-hidden"> (visited)</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section className="panel learn-chapter" aria-labelledby="learn-heading">
          <div className="panel__head">
            <h2 id="learn-heading" className="learn-heading" tabIndex={-1} ref={headingRef}>
              {chapter.title}
            </h2>
            <span className="faint small num">
              {step + 1}/{CHAPTERS.length}
            </span>
          </div>
          <div className="panel__body" key={chapter.id}>
            {CHAPTER_VIEWS[step]!()}
          </div>
          <div className="learn-nav">
            <button type="button" className="btn btn--ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
              ← Previous
            </button>
            {last ? (
              <Link to={ROUTES.lab} className="btn btn--primary">
                Open the Laboratory →
              </Link>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setStep(step + 1)}>
                Next →
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
