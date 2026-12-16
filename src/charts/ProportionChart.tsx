import { useId, useMemo } from 'react';
import type { Trajectory } from '../model';
import { useElementSize } from '../lib/hooks';
import { COMPARTMENT_BY_KEY } from '../lib/compartments';
import { bandPath, linearScale, nearestIndex, niceTicks, toProportions } from './chartData';

interface Props {
  trajectory: Trajectory;
  cursorTime: number;
  height?: number;
  onSeek?: (t: number) => void;
}

const M = { top: 10, right: 44, bottom: 38, left: 44 };

/**
 * 100 % stacked area of S, I and R proportions over time, ordered bottom-to-top
 * in the direction of flow (S → I → R). Bands carry direct labels and the
 * infectious band is hatched, so the chart does not rely on colour alone.
 */
export function ProportionChart({ trajectory, cursorTime, height = 300, onSeek }: Props) {
  const uid = useId().replace(/:/g, '');
  const [ref, { width }] = useElementSize<HTMLDivElement>();
  const w = Math.max(width, 240);
  const innerW = w - M.left - M.right;
  const innerH = height - M.top - M.bottom;
  const time = trajectory.time;
  const tEnd = time[time.length - 1] ?? 1;

  const x = useMemo(() => linearScale([0, tEnd], [M.left, M.left + innerW]), [tEnd, innerW]);
  const y = useMemo(() => linearScale([0, 1], [M.top + innerH, M.top]), [innerH]);

  const { bands, props } = useMemo(() => {
    const p = toProportions(trajectory);
    const zero = p.s.map(() => 0);
    const sTop = p.s;
    const iTop = p.s.map((v, k) => v + (p.i[k] ?? 0));
    const ones = p.s.map(() => 1);
    return {
      props: p,
      bands: {
        s: bandPath(time, zero, sTop, x, y),
        i: bandPath(time, sTop, iTop, x, y),
        r: bandPath(time, iTop, ones, x, y),
      },
    };
  }, [trajectory, time, x, y]);

  const k = nearestIndex(time, cursorTime);
  const cur = { s: props.s[k] ?? 0, i: props.i[k] ?? 0, r: props.r[k] ?? 0 };
  const cx = x(cursorTime);
  const xTicks = niceTicks(0, tEnd, Math.max(2, Math.floor(innerW / 80)));
  const S = COMPARTMENT_BY_KEY.susceptible;
  const I = COMPARTMENT_BY_KEY.infectious;
  const R = COMPARTMENT_BY_KEY.recovered;

  // Right-edge direct labels at the vertical middle of each band at the cursor.
  const labelY = {
    s: y(cur.s / 2),
    i: y(cur.s + cur.i / 2),
    r: y(cur.s + cur.i + cur.r / 2),
  };

  const seekFromEvent = (clientX: number, target: SVGRectElement) => {
    if (!onSeek) return;
    const rect = (target.ownerSVGElement ?? target).getBoundingClientRect();
    const px = (clientX - rect.left) * (w / rect.width);
    onSeek(Math.min(Math.max(x.invert(px), 0), tEnd));
  };

  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const titleId = `${uid}-t`;

  return (
    <figure className="chart" aria-labelledby={titleId}>
      <figcaption className="chart__caption">
        <span id={titleId} className="chart__title">
          Population proportions over time
        </span>
        <span className="chart__desc">Share of the population in each compartment. Bands always sum to 100%.</span>
      </figcaption>
      <div className="chart__plot" ref={ref}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          role="img"
          aria-label={`Stacked proportions. At day ${Math.round(cursorTime)}: susceptible ${pct(cur.s)}, infectious ${pct(cur.i)}, recovered ${pct(cur.r)}.`}
        >
          <defs>
            <pattern id={`${uid}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill={I.color} fillOpacity="0.55" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#0a101c" strokeWidth="1.6" strokeOpacity="0.55" />
            </pattern>
          </defs>
          <path d={bands.s} fill={S.color} fillOpacity="0.32" stroke={S.color} strokeWidth="1" />
          <path d={bands.i} fill={`url(#${uid}-hatch)`} stroke={I.color} strokeWidth="1" />
          <path d={bands.r} fill={R.color} fillOpacity="0.32" stroke={R.color} strokeWidth="1" />

          <g className="chart__grid" aria-hidden="true">
            {[0, 0.5, 1].map((v) => (
              <text key={v} x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="chart__tick">
                {v * 100}%
              </text>
            ))}
            {xTicks.map((v) => (
              <text key={v} x={x(v)} y={M.top + innerH + 18} textAnchor="middle" className="chart__tick">
                {v}
              </text>
            ))}
            <text x={M.left + innerW / 2} y={height - 4} textAnchor="middle" className="chart__axis-label">
              Time (days)
            </text>
          </g>

          <g className="chart__cursor" aria-hidden="true">
            <line x1={cx} x2={cx} y1={M.top} y2={M.top + innerH} />
          </g>

          <g className="chart__band-labels" aria-hidden="true">
            {cur.s > 0.06 && (
              <text x={M.left + innerW + 6} y={labelY.s} dy="0.32em" fill={S.color}>
                S
              </text>
            )}
            {cur.i > 0.06 && (
              <text x={M.left + innerW + 6} y={labelY.i} dy="0.32em" fill={I.color}>
                I
              </text>
            )}
            {cur.r > 0.06 && (
              <text x={M.left + innerW + 6} y={labelY.r} dy="0.32em" fill={R.color}>
                R
              </text>
            )}
          </g>

          {onSeek && (
            <rect
              x={M.left}
              y={M.top}
              width={innerW}
              height={innerH}
              fill="transparent"
              className="chart__hit is-seekable"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                seekFromEvent(e.clientX, e.currentTarget);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) seekFromEvent(e.clientX, e.currentTarget);
              }}
            />
          )}
        </svg>
      </div>
    </figure>
  );
}
