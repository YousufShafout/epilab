import { useEffect, useMemo, useRef } from 'react';
import type { SirState } from '../../model';
import { COMPARTMENT_BY_KEY } from '../../lib/compartments';
import { useElementSize, useReducedMotion } from '../../lib/hooks';
import { seededPermutation, mulberry32 } from '../../lib/random';
import { assignDotStates, dotCounts, DotState, sunflowerLayout } from './layout';

interface Props {
  state: SirState;
  /** People immune at t = 0, i.e. R(0). */
  immuneAtStart: number;
  population: number;
  dots?: number;
  seed?: number;
  /** Optional accessible label override. */
  label?: string;
  className?: string;
}

const COLORS = {
  s: COMPARTMENT_BY_KEY.susceptible.color,
  i: COMPARTMENT_BY_KEY.infectious.color,
  r: COMPARTMENT_BY_KEY.recovered.color,
};
const POP_MS = 450;

/**
 * Canvas rendering of the fictional population. Each symbol stands for
 * `population / dots` people. Positions are illustrative only: the SIR model
 * assumes homogeneous mixing and contains no spatial information.
 */
export function PopulationCanvas({
  state,
  immuneAtStart,
  population,
  dots = 500,
  seed = 7,
  label,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const reduced = useReducedMotion();

  const layout = useMemo(() => sunflowerLayout(dots), [dots]);
  const order = useMemo(() => seededPermutation(dots, seed), [dots, seed]);
  const phases = useMemo(() => {
    const rand = mulberry32(seed * 31 + 1);
    return Array.from({ length: dots }, () => [rand() * Math.PI * 2, rand() * Math.PI * 2, 0.6 + rand() * 0.6] as const);
  }, [dots, seed]);

  const counts = dotCounts(state, immuneAtStart, population, dots);

  // Mutable render state lives in a ref so the draw loop never re-subscribes.
  const live = useRef({
    states: new Uint8Array(dots),
    prev: new Uint8Array(dots),
    changedAt: new Float64Array(dots),
    initialised: false,
  });
  if (live.current.states.length !== dots) {
    live.current = {
      states: new Uint8Array(dots),
      prev: new Uint8Array(dots),
      changedAt: new Float64Array(dots),
      initialised: false,
    };
  }

  // Recompute dot states when the counts change, recording when each dot changed.
  const { immuneAtStart: cImm, recovered: cRec, infectious: cInf } = counts;
  useEffect(() => {
    const l = live.current;
    const now = performance.now();
    const next = assignDotStates(order, { immuneAtStart: cImm, recovered: cRec, infectious: cInf, susceptible: 0 });
    for (let d = 0; d < dots; d++) {
      const prev = l.states[d]!;
      const cur = next[d]!;
      if (l.initialised && prev !== cur) {
        l.prev[d] = prev;
        l.changedAt[d] = now;
      }
    }
    l.states.set(next);
    l.initialised = true;
  }, [order, cImm, cRec, cInf, dots]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = size.width;
    const h = size.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const radius = Math.min(w, h) / 2 - 10;
    const cx = w / 2;
    const cy = h / 2;
    const cell = radius * Math.sqrt(Math.PI / dots);
    const dotR = cell * 0.34;
    const drift = reduced ? 0 : cell * 0.14;

    let frame = 0;
    const draw = (now: number) => {
      const l = live.current;
      ctx.clearRect(0, 0, w, h);

      // Dish: hairline rim and faint concentric guides.
      ctx.strokeStyle = 'rgba(160,178,206,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + cell * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160,178,206,0.06)';
      for (const f of [0.33, 0.66]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
        ctx.stroke();
      }

      const t = now / 1000;
      for (let d = 0; d < dots; d++) {
        const p = layout[d]!;
        const ph = phases[d]!;
        const x = cx + p.x * radius + (drift ? Math.sin(t * ph[2] + ph[0]) * drift : 0);
        const y = cy + p.y * radius + (drift ? Math.cos(t * ph[2] * 0.8 + ph[1]) * drift : 0);
        const st = l.states[d] as DotState;

        let scale = 1;
        if (!reduced) {
          const age = now - l.changedAt[d]!;
          if (l.changedAt[d]! > 0 && age < POP_MS) {
            const k = age / POP_MS;
            scale = 1 + 0.6 * (1 - k) * (1 - k);
          }
        }
        const r = dotR * scale;

        switch (st) {
          case DotState.Susceptible:
            ctx.strokeStyle = COLORS.s;
            ctx.lineWidth = Math.max(1.1, dotR * 0.42);
            ctx.beginPath();
            ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            break;
          case DotState.Infectious: {
            const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3 + ph[0]);
            ctx.fillStyle = `rgba(240,165,44,${0.1 + 0.12 * pulse})`;
            ctx.beginPath();
            ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = COLORS.i;
            ctx.beginPath();
            ctx.moveTo(x, y - r * 1.25);
            ctx.lineTo(x + r * 1.25, y);
            ctx.lineTo(x, y + r * 1.25);
            ctx.lineTo(x - r * 1.25, y);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case DotState.Recovered:
            ctx.fillStyle = COLORS.r;
            ctx.fillRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
            break;
          case DotState.ImmuneAtStart:
            ctx.strokeStyle = COLORS.r;
            ctx.lineWidth = Math.max(1.1, dotR * 0.4);
            ctx.strokeRect(x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5);
            break;
        }
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };

    if (reduced) {
      draw(performance.now());
    } else {
      frame = requestAnimationFrame(draw);
    }
    return () => cancelAnimationFrame(frame);
    // In reduced-motion mode the canvas redraws only when the counts change.
  }, [size.width, size.height, dots, layout, phases, reduced, cImm, cRec, cInf]);

  const perDot = population / dots;
  const aria =
    label ??
    `Illustration of ${population.toLocaleString('en-GB')} people as ${dots} symbols (each about ${perDot.toFixed(
      perDot % 1 ? 1 : 0,
    )} people): ${counts.susceptible} susceptible rings, ${counts.infectious} infectious diamonds, ${
      counts.recovered
    } recovered squares${counts.immuneAtStart ? ` and ${counts.immuneAtStart} hollow squares immune from the start` : ''}.`;

  return (
    <div ref={wrapRef} className={`population-canvas ${className ?? ''}`}>
      <canvas ref={canvasRef} role="img" aria-label={aria} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
