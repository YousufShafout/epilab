import { REFERENCES } from '../content/references';
import { Link, ROUTES } from '../lib/router';
import '../styles/methods.css';

const LAYERS = [
  ['src/model', 'SIR engine: equations, RK4/Euler integrators, analytical results, presets. Pure TypeScript with no React.'],
  ['src/state', 'Playback reducer and the useSimulation hook that binds a precomputed run to an animation clock.'],
  ['src/charts', 'Hand-written, accessible SVG charts (time series, proportions, state bar) and chart-data helpers.'],
  ['src/components', 'Population canvas, controls, transport bar, readouts and site chrome.'],
  ['src/content', 'Educational copy, quiz data, comparison explanations and references.'],
  ['src/pages', 'One component per route: Landing, Laboratory, Compare, Learn, Methods, About.'],
] as const;

export function AboutPage() {
  return (
    <div className="container methods about">
      <header className="page-head">
        <p className="eyebrow">About &amp; documentation</p>
        <h1>About EpiLab</h1>
        <p className="lede">
          An interactive educational laboratory for exploring how a simplified, hypothetical epidemic evolves in a
          fictional population.
        </p>
      </header>

      <div className="methods-body">
        <section className="methods-section" aria-labelledby="disclaimer">
          <h2 id="disclaimer">Educational disclaimer</h2>
          <div className="callout callout--warn">
            <p>
              <strong>EpiLab is for learning only.</strong> It simulates a fictional population with fixed, invented
              parameters. It does not model any real pathogen, place or outbreak. It makes no predictions and gives no
              medical, clinical or public-health advice. Do not use its output to make decisions about health. For
              real-world information, consult qualified public-health authorities.
            </p>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="objectives">
          <h2 id="objectives">Project objectives</h2>
          <ul className="assumption-list">
            <li>Make the behaviour of the SIR model tangible through direct manipulation and animation.</li>
            <li>Show how starting immunity changes an epidemic curve, and why a threshold exists in the model.</li>
            <li>Present the mathematics, numerical method and limitations transparently and accurately.</li>
            <li>Demonstrate careful engineering: a tested, deterministic engine, accessible visualisations and a static build.</li>
          </ul>
        </section>

        <section className="methods-section" aria-labelledby="architecture">
          <h2 id="architecture">Technical architecture</h2>
          <div className="prose">
            <p>
              A static single-page application built with <strong>React</strong>, strict <strong>TypeScript</strong>{' '}
              and <strong>Vite</strong>. It has no backend, accounts, database, analytics, external APIs or runtime
              network requests; fonts are bundled. The key decision is that the entire simulation is computed in advance
              by a pure function. Playback, scrubbing, charts and comparisons all read that one result, which makes the
              app deterministic and easy to test.
            </p>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Layer</th>
                  <th scope="col">Responsibility</th>
                </tr>
              </thead>
              <tbody>
                {LAYERS.map(([path, desc]) => (
                  <tr key={path}>
                    <th scope="row" className="mono">
                      {path}
                    </th>
                    <td>{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="prose">
            <p>
              Testing uses <strong>Vitest</strong> for the engine, playback logic, chart data and components, and{' '}
              <strong>Playwright</strong> with axe-core for navigation, controls, responsive layout and basic
              accessibility in a real browser. Charts are hand-written SVG and the equations use native MathML, so no
              charting or maths-typesetting library is shipped.
            </p>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="methodology">
          <h2 id="methodology">Scientific methodology</h2>
          <div className="prose">
            <p>
              The deterministic SIR equations are integrated with a fourth-order Runge–Kutta method (step 0.05 days),
              with a projection step that conserves population exactly and keeps every compartment non-negative. The
              solver is verified against exact analytical results for the final epidemic size and peak height. Full
              details, assumptions and limitations are on the <Link to={ROUTES.methods}>Methods page</Link>.
            </p>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="accessibility">
          <h2 id="accessibility">Accessibility</h2>
          <div className="prose">
            <ul>
              <li>Compartments are encoded by colour, shape (ring, diamond, square) and line style, never by colour alone. The palette follows Okabe and Ito&rsquo;s colour-blind-safe set.</li>
              <li>Every control works from the keyboard. Charts can be inspected with the arrow keys and include data tables.</li>
              <li>Animation stops and transitions are removed when the system &ldquo;reduce motion&rdquo; setting is on.</li>
            </ul>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="ai">
          <h2 id="ai">Development</h2>
          <div className="prose">
            <p>
              EpiLab was built with AI-assisted development, with 
              OpenAI Codex contributing to final interface refinement, 
              responsive design, testing and release preparation.
            </p>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="source">
          <h2 id="source">Source code &amp; licences</h2>
          <div className="prose">
            <p>
              <strong>Source code:</strong> a public repository link has not been published yet. It will be added here
              once the project owner publishes the repository.
            </p>
            <p>
              Third-party packages keep their own licences (React: MIT; IBM Plex fonts: SIL Open Font License 1.1).
              See <code>THIRD_PARTY_NOTICES.md</code> in the repository. IBM Plex™ is a trademark of IBM Corp.
            </p>
          </div>
        </section>

        <section className="methods-section" aria-labelledby="about-refs">
          <h2 id="about-refs">References</h2>
          <ol className="reference-list">
            {REFERENCES.slice(0, 6).map((r) => (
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
              </li>
            ))}
          </ol>
          <p className="small muted">
            The full list, including numerical-methods and colour references, is on the{' '}
            <Link to={`${ROUTES.methods}`}>Methods page</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
