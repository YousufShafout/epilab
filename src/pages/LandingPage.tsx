import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { immunityThreshold, basicReproductionNumber, getPreset, type ScenarioConfig } from '../model';
import { useSimulation } from '../state/useSimulation';
import { useReducedMotion } from '../lib/hooks';
import { Link, ROUTES } from '../lib/router';
import { COMPARTMENTS } from '../lib/compartments';
import { formatPeople } from '../lib/format';
import { linePath, linearScale } from '../charts';
import { PopulationCanvas } from '../components/population/PopulationCanvas';
import { CompartmentGlyph } from '../components/CompartmentGlyph';
import '../styles/landing.css';

const HERO_PRESET = 'moderate' as const;

function HeroSparkline({ time, series, cursor }: { time: readonly number[]; series: { color: string; dash: string; values: readonly number[] }[]; cursor: number }) {
  const w = 420;
  const h = 96;
  const tEnd = time[time.length - 1] ?? 1;
  const x = linearScale([0, tEnd], [0, w]);
  const y = linearScale([0, 1000], [h - 2, 2]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="hero-spark" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <clipPath id="hero-reveal">
          <rect x="0" y="0" width={x(cursor)} height={h} />
        </clipPath>
      </defs>
      {series.map((s) => (
        <g key={s.color}>
          <path d={linePath(time, s.values, x, y)} fill="none" stroke={s.color} strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray={s.dash || undefined} vectorEffect="non-scaling-stroke" />
          <path d={linePath(time, s.values, x, y)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash || undefined} clipPath="url(#hero-reveal)" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
      <line x1={x(cursor)} x2={x(cursor)} y1="0" y2={h} stroke="var(--ivory)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function HeroSimulation() {
  const id = useId();
  const reduced = useReducedMotion();
  const [config, setConfig] = useState<ScenarioConfig>({ presetId: HERO_PRESET, startingImmunity: 0, initialInfectious: 5 });
  const { trajectory, playback, current, dispatch, summary } = useSimulation(config, 90);
  const restartTimer = useRef<number | undefined>(undefined);

  // Autoplay in a loop, unless the user prefers reduced motion.
  useEffect(() => {
    if (reduced) {
      dispatch({ type: 'pause' });
      dispatch({ type: 'seek', time: 24 });
      return;
    }
    dispatch({ type: 'setSpeed', speed: 2 });
    dispatch({ type: 'play' });
  }, [reduced, dispatch]);

  useEffect(() => {
    if (reduced || playback.playing || playback.time < playback.duration) return;
    restartTimer.current = window.setTimeout(() => dispatch({ type: 'play' }), 1800);
    return () => window.clearTimeout(restartTimer.current);
  }, [reduced, playback.playing, playback.time, playback.duration, dispatch]);

  const series = useMemo(
    () => COMPARTMENTS.map((c) => ({ color: c.color, dash: c.dash, values: trajectory[c.key] })),
    [trajectory],
  );
  const r0 = basicReproductionNumber(getPreset(HERO_PRESET));
  const pct = Math.round(config.startingImmunity * 100);

  return (
    <div className="hero-sim panel">
      <div className="hero-sim__head">
        <span className="eyebrow">Live model · day {Math.floor(playback.time).toString().padStart(2, '0')}</span>
        <button
          type="button"
          className="btn btn--ghost small hero-sim__toggle"
          onClick={() => dispatch({ type: 'toggle' })}
          aria-label={playback.playing ? 'Pause the preview animation' : 'Play the preview animation'}
        >
          {playback.playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div className="hero-sim__canvas">
        <PopulationCanvas
          state={current}
          immuneAtStart={trajectory.recovered[0] ?? 0}
          population={1000}
          dots={400}
          seed={3}
        />
      </div>
      <dl className="hero-sim__counts">
        {COMPARTMENTS.map((c) => (
          <div key={c.key}>
            <dt>
              <CompartmentGlyph compartment={c.key} size={10} /> {c.label}
            </dt>
            <dd className="num">{formatPeople(current[c.key])}</dd>
          </div>
        ))}
      </dl>
      <HeroSparkline time={trajectory.time} series={series} cursor={playback.time} />
      <div className="field hero-sim__control">
        <label className="field__label" htmlFor={`${id}-imm`}>
          <span>Try it: starting immunity</span>
          <span className="field__value">{pct}%</span>
        </label>
        <input
          id={`${id}-imm`}
          type="range"
          min={0}
          max={90}
          step={5}
          value={pct}
          style={{ '--pct': `${(pct / 90) * 100}%` } as React.CSSProperties}
          aria-valuetext={`${pct}% immune at the start`}
          onChange={(e) => {
            setConfig((c) => ({ ...c, startingImmunity: Number(e.target.value) / 100 }));
            dispatch({ type: 'restart' });
            if (!reduced) dispatch({ type: 'play' });
          }}
        />
        <p className="field__hint" aria-live="polite">
          {summary.growsInitially
            ? `Peak: ${formatPeople(summary.peakInfectious)} infectious at once.`
            : `Above ${Math.round(immunityThreshold(r0) * 100)}% immunity, infections cannot grow in this model.`}
        </p>
      </div>
    </div>
  );
}

const CONCEPTS = [
  {
    to: ROUTES.learn,
    eyebrow: '01 · Compartments',
    title: 'Susceptible, infectious, recovered',
    body: 'Everyone is in one of three groups, and people move in one direction only.',
    art: 'flow',
  },
  {
    to: ROUTES.lab,
    eyebrow: '02 · The curve',
    title: 'Why infections rise, peak and fall',
    body: 'The peak arrives when each case causes exactly one more.',
    art: 'curve',
  },
  {
    to: ROUTES.compare,
    eyebrow: '03 · Immunity',
    title: 'Starting immunity and the threshold',
    body: 'Compare scenarios and find where growth becomes impossible.',
    art: 'threshold',
  },
  {
    to: ROUTES.methods,
    eyebrow: '04 · Method',
    title: 'Equations, numerics and limits',
    body: 'The mathematics, its assumptions, and what it cannot tell you.',
    art: 'equation',
  },
] as const;

function ConceptArt({ kind }: { kind: (typeof CONCEPTS)[number]['art'] }) {
  const common = { width: '100%', height: 56, viewBox: '0 0 160 56', 'aria-hidden': true, focusable: false } as const;
  switch (kind) {
    case 'flow':
      return (
        <svg {...common}>
          <circle cx="20" cy="28" r="9" fill="none" stroke="var(--c-s)" strokeWidth="2.5" />
          <path d="M80 16 L92 28 L80 40 L68 28Z" fill="var(--c-i)" />
          <rect x="128" y="18" width="20" height="20" rx="2" fill="var(--c-r)" />
          <path d="M35 28h24M101 28h20" stroke="var(--text-faint)" strokeWidth="1.5" />
        </svg>
      );
    case 'curve':
      return (
        <svg {...common}>
          <path d="M4 50 C40 50 50 8 70 8 S 100 48 156 50" fill="none" stroke="var(--c-i)" strokeWidth="2.5" />
          <line x1="70" y1="4" x2="70" y2="54" stroke="var(--text-faint)" strokeDasharray="2 3" />
        </svg>
      );
    case 'threshold':
      return (
        <svg {...common}>
          <path d="M4 50 C40 50 50 10 70 10 S 100 48 156 50" fill="none" stroke="var(--scn-a)" strokeWidth="2" />
          <path d="M4 50 C50 50 70 34 90 34 S 120 49 156 50" fill="none" stroke="var(--scn-b)" strokeWidth="2" strokeDasharray="6 4" />
        </svg>
      );
    case 'equation':
      return (
        <svg {...common}>
          <text x="4" y="36" fill="var(--text-muted)" fontFamily="var(--font-serif)" fontSize="20" fontStyle="italic">
            dI/dt = βSI/N − γI
          </text>
        </svg>
      );
  }
}

export function LandingPage() {
  return (
    <div className="landing">
      <section className="container hero">
        <div className="hero__copy">
          <p className="eyebrow">Epidemiological Simulation Laboratory</p>
          <h1 className="hero__title">
            See how an epidemic <em>rises</em>, <em>peaks</em> and <em>fades</em>.
          </h1>
          <p className="lede">
            EpiLab is an interactive laboratory for the classic SIR model. Explore a fictional population of 1,000,
            change how many start immune, and watch the mathematics respond in real time.
          </p>
          <div className="cluster hero__actions">
            <Link to={ROUTES.lab} className="btn btn--primary btn--lg">
              Launch Laboratory
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </Link>
            <Link to={ROUTES.learn} className="btn btn--lg">
              Guided lesson
            </Link>
          </div>
          <p className="hero__note small faint">
            Runs entirely in your browser. Fictional scenarios only, not a forecast of any real disease.
          </p>
        </div>
        <HeroSimulation />
      </section>

      <section className="container concepts" aria-labelledby="concepts-title">
        <h2 id="concepts-title" className="eyebrow concepts__title">
          Inside the laboratory
        </h2>
        <ul className="concepts__grid">
          {CONCEPTS.map((c) => (
            <li key={c.eyebrow}>
              <Link to={c.to} className="concept">
                <ConceptArt kind={c.art} />
                <span className="eyebrow">{c.eyebrow}</span>
                <span className="concept__title">{c.title}</span>
                <span className="concept__body">{c.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
