import { useMemo, useState } from 'react';
import { simulate, summarize, toParameters, DEFAULT_OPTIONS } from '../model';
import { TimeSeriesChart, type ChartSeries } from '../charts';
import { REFERENCES } from '../content/references';
import { Link, ROUTES } from '../lib/router';
import { CompartmentGlyph } from '../components/CompartmentGlyph';
import '../styles/methods.css';

const SECTIONS = [
  ['model', 'The model'],
  ['equations', 'Equations'],
  ['variables', 'Variables'],
  ['results', 'Key results'],
  ['numerics', 'Numerical method'],
  ['assumptions', 'Assumptions'],
  ['limitations', 'Limitations'],
  ['verification', 'Verification'],
  ['references', 'References'],
] as const;

/* ---------- MathML helpers (rendered natively by the browser, no library) ---------- */
const Frac = ({ n, d }: { n: React.ReactNode; d: React.ReactNode }) => (
  <mfrac>
    <mrow>{n}</mrow>
    <mrow>{d}</mrow>
  </mfrac>
);
const Sub = ({ b, s }: { b: string; s: string }) => (
  <msub>
    <mi>{b}</mi>
    <mn>{s}</mn>
  </msub>
);
const dt = (v: string) => <Frac n={<><mi>d</mi><mi>{v}</mi></>} d={<><mi>d</mi><mi>t</mi></>} />;

function Equation({ label, children, id }: { label: string; children: React.ReactNode; id?: string }) {
  return (
    <div className="equation" id={id}>
      <math display="block" aria-label={label}>
        {children}
      </math>
      <span className="equation__label">{label}</span>
    </div>
  );
}

function FlowDiagram() {
  return (
    <svg viewBox="0 0 640 120" className="flow-diagram" role="img" aria-labelledby="flow-title">
      <title id="flow-title">
        Flow diagram: people move from Susceptible to Infectious at rate beta S I over N, and from Infectious to
        Recovered at rate gamma I.
      </title>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="var(--text-muted)" />
        </marker>
      </defs>
      {[
        { x: 20, k: 'S', name: 'Susceptible', c: 'var(--c-s)' },
        { x: 250, k: 'I', name: 'Infectious', c: 'var(--c-i)' },
        { x: 480, k: 'R', name: 'Recovered', c: 'var(--c-r)' },
      ].map((b) => (
        <g key={b.k}>
          <rect x={b.x} y="22" width="140" height="76" rx="4" fill="var(--surface-2)" stroke={b.c} strokeWidth="1.5" />
          <text x={b.x + 70} y="58" textAnchor="middle" className="flow-diagram__letter" fill={b.c}>
            {b.k}
          </text>
          <text x={b.x + 70} y="82" textAnchor="middle" className="flow-diagram__name">
            {b.name}
          </text>
        </g>
      ))}
      <line x1="166" y1="60" x2="244" y2="60" stroke="var(--text-muted)" strokeWidth="1.5" markerEnd="url(#arrow)" />
      <line x1="396" y1="60" x2="474" y2="60" stroke="var(--text-muted)" strokeWidth="1.5" markerEnd="url(#arrow)" />
      <text x="205" y="48" textAnchor="middle" className="flow-diagram__rate">
        β·S·I / N
      </text>
      <text x="435" y="48" textAnchor="middle" className="flow-diagram__rate">
        γ·I
      </text>
    </svg>
  );
}

const STEP_SIZES = [0.05, 0.25, 0.5, 1] as const;

function NumericsDemo() {
  const [h, setH] = useState<(typeof STEP_SIZES)[number]>(1);
  const params = useMemo(() => toParameters({ presetId: 'rapid', startingImmunity: 0, initialInfectious: 5 }, 60), []);
  const reference = useMemo(() => simulate(params, { method: 'rk4', stepSize: 0.01, samplesPerDay: 1 }), [params]);
  const euler = useMemo(() => simulate(params, { method: 'euler', stepSize: h, samplesPerDay: 1 }), [params, h]);
  const rk4 = useMemo(() => simulate(params, { method: 'rk4', stepSize: h, samplesPerDay: 1 }), [params, h]);

  const ref = summarize(reference);
  const errors = [euler, rk4].map((t) => Math.abs(summarize(t).peakInfectious - ref.peakInfectious));

  const series: ChartSeries[] = [
    { id: 'ref', label: 'Reference (RK4, h = 0.01)', color: '#a3b0c4', dash: '', values: reference.infectious, strokeWidth: 4 },
    { id: 'euler', label: `Euler, h = ${h}`, color: '#ff8f7a', dash: '6 4', values: euler.infectious },
    { id: 'rk4', label: `RK4, h = ${h}`, color: '#f0a52c', dash: '2 3', values: rk4.infectious, strokeWidth: 2.5 },
  ];

  return (
    <div className="panel numerics-demo">
      <div className="panel__head">
        <h3 className="panel__title">Try it: step size and accuracy</h3>
        <fieldset className="segmented">
          <legend className="visually-hidden">Step size h (days)</legend>
          {STEP_SIZES.map((s) => (
            <label key={s} className="segmented__option">
              <input type="radio" name="step-size" checked={h === s} onChange={() => setH(s)} aria-label={`Step size ${s} days`} />
              <span>h = {s}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="panel__body stack">
        <TimeSeriesChart
          title="Infectious people computed with different numerical methods (Scenario C, R₀ = 4)"
          time={reference.time}
          series={series}
          yMax={450}
          yLabel="Infectious"
          height={260}
          tableEvery={5}
        />
        <p className="small muted" aria-live="polite">
          Error in the peak height with h = {h} days: Euler{' '}
          <strong className="num">{errors[0]!.toFixed(1)}</strong> people, RK4{' '}
          <strong className="num">{errors[1]!.toFixed(errors[1]! < 0.1 ? 3 : 1)}</strong> people. Halving h cuts Euler&rsquo;s
          error roughly in half (first order) and RK4&rsquo;s roughly sixteen-fold (fourth order). EpiLab uses RK4 with
          h = {DEFAULT_OPTIONS.stepSize} days.
        </p>
      </div>
    </div>
  );
}

export function MethodsPage() {
  return (
    <div className="container methods">
      <header className="page-head">
        <p className="eyebrow">Mathematics &amp; methodology</p>
        <h1>How the simulation works</h1>
        <p className="lede">
          EpiLab solves the classic SIR equations for a closed, fictional population of 1,000. This page sets out the
          equations, the numerical method, every assumption, and where the model stops being realistic.
        </p>
      </header>

      <div className="methods-layout">
        <nav className="methods-toc" aria-label="On this page">
          <p className="eyebrow">On this page</p>
          <ol>
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="methods-body">
          <section id="model" className="methods-section">
            <h2>The model</h2>
            <div className="prose">
              <p>
                The SIR model, introduced by Kermack and McKendrick in 1927, divides a population into three{' '}
                <strong>compartments</strong>. Everyone is in exactly one compartment at any moment, and people move in
                one direction only:
              </p>
            </div>
            <FlowDiagram />
            <ul className="compartment-defs">
              <li>
                <CompartmentGlyph compartment="susceptible" /> <strong>S, susceptible.</strong> Not immune; can be
                infected.
              </li>
              <li>
                <CompartmentGlyph compartment="infectious" /> <strong>I, infectious.</strong> Currently infected and able
                to pass infection on.
              </li>
              <li>
                <CompartmentGlyph compartment="recovered" /> <strong>R, recovered or removed.</strong> No longer
                infectious and assumed immune for the rest of the run. In EpiLab it also holds people who start immune.
              </li>
            </ul>
          </section>

          <section id="equations" className="methods-section">
            <h2>Equations</h2>
            <div className="prose">
              <p>The rate of change of each compartment is given by three coupled ordinary differential equations:</p>
            </div>
            <div className="equation-group">
              <Equation label="(1) Susceptible">
                {dt('S')}
                <mo>=</mo>
                <mo>−</mo>
                <Frac n={<><mi>β</mi><mi>S</mi><mi>I</mi></>} d={<mi>N</mi>} />
              </Equation>
              <Equation label="(2) Infectious">
                {dt('I')}
                <mo>=</mo>
                <Frac n={<><mi>β</mi><mi>S</mi><mi>I</mi></>} d={<mi>N</mi>} />
                <mo>−</mo>
                <mi>γ</mi>
                <mi>I</mi>
              </Equation>
              <Equation label="(3) Recovered">
                {dt('R')}
                <mo>=</mo>
                <mi>γ</mi>
                <mi>I</mi>
              </Equation>
            </div>
            <div className="prose">
              <p>
                The term <strong>βSI/N</strong> is the number of new infections per day. With homogeneous mixing, each
                infectious person makes contacts that transmit infection at rate β. Only a fraction S/N of those
                contacts are with susceptible people. The term <strong>γI</strong> is the number of recoveries per day:
                each infectious person recovers at rate γ, so the mean infectious period is 1/γ days.
              </p>
              <p>Adding the three equations shows the population is conserved:</p>
            </div>
            <Equation label="(4) Conservation">
              <Frac n={<><mi>d</mi><mo>(</mo><mi>S</mi><mo>+</mo><mi>I</mi><mo>+</mo><mi>R</mi><mo>)</mo></>} d={<><mi>d</mi><mi>t</mi></>} />
              <mo>=</mo>
              <mn>0</mn>
              <mspace width="1em" />
              <mo>⇒</mo>
              <mspace width="1em" />
              <mi>S</mi>
              <mo>+</mo>
              <mi>I</mi>
              <mo>+</mo>
              <mi>R</mi>
              <mo>=</mo>
              <mi>N</mi>
            </Equation>
          </section>

          <section id="variables" className="methods-section">
            <h2>Variables and parameters</h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Symbol</th>
                    <th scope="col">Meaning</th>
                    <th scope="col">Units</th>
                    <th scope="col">Value in EpiLab</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><th scope="row" className="mono">S(t), I(t), R(t)</th><td>People in each compartment at time t</td><td>people</td><td>computed</td></tr>
                  <tr><th scope="row" className="mono">N</th><td>Total population, S + I + R</td><td>people</td><td>1,000 (fixed)</td></tr>
                  <tr><th scope="row" className="mono">t</th><td>Time</td><td>days (notional)</td><td>0 – 100, 140 or 200</td></tr>
                  <tr><th scope="row" className="mono">β</th><td>Transmission rate</td><td>per day</td><td>0.3, 0.5 or 0.8 (presets A, B, C)</td></tr>
                  <tr><th scope="row" className="mono">γ</th><td>Recovery rate (1 / mean infectious period)</td><td>per day</td><td>0.2 (5-day period)</td></tr>
                  <tr><th scope="row" className="mono">R₀ = β / γ</th><td>Basic reproduction number: infections caused by one infectious person in a fully susceptible population</td><td>none</td><td>1.5, 2.5 or 4.0</td></tr>
                  <tr><th scope="row" className="mono">Rₑ = R₀·S/N</th><td>Effective reproduction number at time t</td><td>none</td><td>computed</td></tr>
                  <tr><th scope="row" className="mono">I₀</th><td>People infectious at t = 0</td><td>people</td><td>0 – 50 (default 5)</td></tr>
                  <tr><th scope="row" className="mono">p</th><td>Starting immunity: fraction of the non-infectious who start in R</td><td>fraction</td><td>0 – 0.95</td></tr>
                </tbody>
              </table>
            </div>
            <div className="prose">
              <p>Initial conditions follow from I₀ and p:</p>
            </div>
            <Equation label="(5) Initial state">
              <mi>I</mi><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><Sub b="I" s="0" />
              <mo>,</mo><mspace width="0.8em" />
              <mi>R</mi><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><mi>p</mi><mo>(</mo><mi>N</mi><mo>−</mo><Sub b="I" s="0" /><mo>)</mo>
              <mo>,</mo><mspace width="0.8em" />
              <mi>S</mi><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>p</mi><mo>)</mo><mo>(</mo><mi>N</mi><mo>−</mo><Sub b="I" s="0" /><mo>)</mo>
            </Equation>
          </section>

          <section id="results" className="methods-section">
            <h2>Key results</h2>
            <h3>Why the curve rises and then falls</h3>
            <div className="prose">
              <p>Equation (2) can be factorised:</p>
            </div>
            <Equation label="(6) Growth condition">
              {dt('I')}
              <mo>=</mo>
              <mi>γ</mi><mi>I</mi>
              <mo>(</mo>
              <Frac n={<><Sub b="R" s="0" /><mi>S</mi></>} d={<mi>N</mi>} />
              <mo>−</mo><mn>1</mn>
              <mo>)</mo>
              <mo>=</mo>
              <mi>γ</mi><mi>I</mi><mo>(</mo>
              <msub><mi>R</mi><mi>e</mi></msub>
              <mo>−</mo><mn>1</mn><mo>)</mo>
            </Equation>
            <div className="prose">
              <p>
                Infections grow while Rₑ = R₀·S/N &gt; 1 and shrink once Rₑ &lt; 1. Every new infection removes someone
                from S, so Rₑ falls over time. The peak of I(t) occurs exactly when <strong>Rₑ = 1</strong>, that is
                when S = N/R₀. After the peak, infections decline even though many people are still susceptible.
              </p>
            </div>
            <h3>The immunity threshold</h3>
            <div className="prose">
              <p>
                If a fraction p starts immune (and I₀ is small), Rₑ on day 0 is about R₀(1 − p). Infections cannot
                grow at all if this is below 1:
              </p>
            </div>
            <Equation label="(7) Threshold">
              <mi>p</mi>
              <mo>&gt;</mo>
              <msub><mi>p</mi><mi>c</mi></msub>
              <mo>=</mo>
              <mn>1</mn>
              <mo>−</mo>
              <Frac n={<mn>1</mn>} d={<Sub b="R" s="0" />} />
            </Equation>
            <div className="prose">
              <p>
                For the presets this gives 33%, 60% and 75%. In real populations the threshold is affected by uneven
                mixing, imperfect or waning immunity and other factors (Fine et al., 2011). The formula is a property of
                this simple model, not a target for any real situation.
              </p>
            </div>
            <h3>Peak size and final size</h3>
            <div className="prose">
              <p>
                Dividing equation (1) by equation (3) and integrating gives exact results that EpiLab&rsquo;s automated
                tests use to check the numerical solver. The peak number infectious (when S₀ &gt; N/R₀) and the number
                still susceptible after the epidemic ends, S∞, satisfy:
              </p>
            </div>
            <Equation label="(8) Peak">
              <msub><mi>I</mi><mi>max</mi></msub>
              <mo>=</mo>
              <Sub b="I" s="0" /><mo>+</mo><Sub b="S" s="0" />
              <mo>−</mo>
              <Frac n={<mi>N</mi>} d={<Sub b="R" s="0" />} />
              <mo>(</mo><mn>1</mn><mo>+</mo><mi>ln</mi>
              <Frac n={<><Sub b="S" s="0" /><Sub b="R" s="0" /></>} d={<mi>N</mi>} />
              <mo>)</mo>
            </Equation>
            <Equation label="(9) Final size">
              <mi>ln</mi>
              <Frac n={<Sub b="S" s="0" />} d={<msub><mi>S</mi><mi>∞</mi></msub>} />
              <mo>=</mo>
              <Frac n={<Sub b="R" s="0" />} d={<mi>N</mi>} />
              <mo>(</mo>
              <Sub b="S" s="0" /><mo>+</mo><Sub b="I" s="0" /><mo>−</mo><msub><mi>S</mi><mi>∞</mi></msub>
              <mo>)</mo>
            </Equation>
            <div className="prose">
              <p>
                Equation (9) always has a solution with S∞ &gt; 0. In this model an epidemic ends because transmission
                runs out of susceptible people to reach, not because everyone has been infected.
              </p>
            </div>
          </section>

          <section id="numerics" className="methods-section">
            <h2>Numerical method</h2>
            <div className="prose">
              <p>
                A computer cannot follow continuous time, so the equations are advanced in small steps of size h. The
                simplest method, <strong>forward Euler</strong>, assumes the rates stay constant during each step:
              </p>
            </div>
            <Equation label="(10) Euler step">
              <msub><mi>S</mi><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msub>
              <mo>=</mo>
              <msub><mi>S</mi><mi>n</mi></msub>
              <mo>−</mo>
              <mi>h</mi>
              <mo>·</mo>
              <Frac n={<><mi>β</mi><msub><mi>S</mi><mi>n</mi></msub><msub><mi>I</mi><mi>n</mi></msub></>} d={<mi>N</mi>} />
            </Equation>
            <div className="prose">
              <p>
                Euler&rsquo;s error shrinks only in proportion to h. EpiLab instead uses the classical{' '}
                <strong>fourth-order Runge–Kutta method (RK4)</strong>. RK4 samples the rates four times per step (at
                the start, twice at the midpoint, and at the end) and combines them with weights 1/6, 2/6, 2/6, 1/6.
                Its error shrinks in proportion to h⁴.
              </p>
              <ul>
                <li>
                  Internal step h = {DEFAULT_OPTIONS.stepSize} days; results are recorded {DEFAULT_OPTIONS.samplesPerDay}{' '}
                  times per day.
                </li>
                <li>
                  After every step the state is <strong>projected</strong>: S and I are clamped to be non-negative and R
                  is set to N − S − I. Population is then conserved exactly and no compartment can go negative, even
                  with deliberately coarse steps. At EpiLab&rsquo;s step size the projection only removes floating-point
                  rounding.
                </li>
                <li>
                  The whole run is computed in advance. Playback, scrubbing and charts only read the stored results, so
                  identical settings always give identical output.
                </li>
                <li>Displayed counts are rounded to whole people; the model itself treats people as continuous.</li>
              </ul>
            </div>
            <NumericsDemo />
          </section>

          <section id="assumptions" className="methods-section">
            <h2>Assumptions</h2>
            <ol className="assumption-list">
              <li><strong>Closed population.</strong> No births, deaths from other causes, or migration; N is constant.</li>
              <li><strong>Homogeneous mixing.</strong> Everyone is equally likely to contact everyone else. There is no geography, household, age or network structure.</li>
              <li><strong>Constant rates.</strong> β and γ never change. There is no change in behaviour, season or intervention.</li>
              <li><strong>Immediate infectiousness.</strong> There is no latent (exposed) period between infection and becoming infectious.</li>
              <li><strong>Exponentially distributed infectious period</strong> with mean 1/γ, as implied by a constant recovery rate.</li>
              <li><strong>Permanent immunity.</strong> People in R never return to S.</li>
              <li><strong>Deterministic and continuous.</strong> No chance events; fractions of people are allowed. Real small outbreaks can fade out by chance, which this model cannot show.</li>
              <li><strong>Fictional parameters.</strong> The presets are round teaching values, not estimates for any real pathogen.</li>
            </ol>
          </section>

          <section id="limitations" className="methods-section">
            <h2>Scientific limitations</h2>
            <div className="prose">
              <p>
                Because of these assumptions, EpiLab is a tool for building intuition about <em>why</em> epidemic curves
                have their shape. It is not a tool for saying <em>what will happen</em>. Real epidemiological
                forecasting uses observed data, estimates parameters with uncertainty, uses richer model structures
                (for example latent periods, age groups, contact networks, waning immunity and interventions), compares
                several models, and is reviewed by experts. EpiLab does none of these.
              </p>
              <p>
                The results here must not be used for public-health, clinical or personal decisions. See{' '}
                <Link to={ROUTES.about}>About</Link> for the full disclaimer.
              </p>
            </div>
          </section>

          <section id="verification" className="methods-section">
            <h2>Verification</h2>
            <div className="prose">
              <p>The engine is covered by automated tests (Vitest), including:</p>
              <ul>
                <li>S + I + R = N at every sample, for both integrators and extreme parameters;</li>
                <li>no negative compartments, S never increasing, R never decreasing;</li>
                <li>boundary cases: no initial infections, 100% immunity, β = 0, everyone initially infectious;</li>
                <li>
                  agreement with the exact final-size relation (9) to within 0.05 people, and with the peak formula (8);
                </li>
                <li>the peak occurring where Rₑ = 1, and no growth above the threshold (7);</li>
                <li>bit-for-bit reproducibility and replay consistency.</li>
              </ul>
            </div>
          </section>

          <section id="references" className="methods-section">
            <h2>References</h2>
            <ol className="reference-list">
              {REFERENCES.map((r) => (
                <li key={r.id}>
                  <p>
                    {r.citation}{' '}
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        {r.url.replace('https://', '')}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    )}
                  </p>
                  <p className="small faint">{r.note}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
