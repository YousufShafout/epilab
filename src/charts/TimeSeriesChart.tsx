import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useElementSize } from '../lib/hooks';
import {
  linePath,
  linearScale,
  nearestIndex,
  niceTicks,
  tableRows,
  type ChartSeries,
} from './chartData';

export interface ChartMarker {
  readonly time: number;
  readonly label: string;
}
export interface ChartReferenceLine {
  readonly value: number;
  readonly label: string;
}

export interface TimeSeriesChartProps {
  /** Accessible title (also rendered as the figure caption). */
  title: string;
  description?: string;
  time: readonly number[];
  series: readonly ChartSeries[];
  yMax: number;
  yLabel: string;
  xLabel?: string;
  /** Playback cursor (days). */
  cursorTime?: number;
  /** Curves after this time are drawn faint ("not yet played"). */
  revealUpTo?: number;
  /** If provided, clicking/dragging on the plot seeks to that time. */
  onSeek?: (time: number) => void;
  height?: number;
  formatValue?: (v: number) => string;
  markers?: readonly ChartMarker[];
  referenceLines?: readonly ChartReferenceLine[];
  /** Sampling interval (days) of the accessible data table. */
  tableEvery?: number;
  hideCaption?: boolean;
}

const M = { top: 14, right: 18, bottom: 38, left: 56 };

export function TimeSeriesChart({
  title,
  description,
  time,
  series,
  yMax,
  yLabel,
  xLabel = 'Time (days)',
  cursorTime,
  revealUpTo,
  onSeek,
  height = 300,
  formatValue = (v) => Math.round(v).toLocaleString('en-GB'),
  markers = [],
  referenceLines = [],
  tableEvery = 10,
  hideCaption = false,
}: TimeSeriesChartProps) {
  const uid = useId().replace(/:/g, '');
  const [wrapRef, { width }] = useElementSize<HTMLDivElement>();
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const w = Math.max(width, 280);
  const innerW = w - M.left - M.right;
  const innerH = height - M.top - M.bottom;
  const tEnd = time[time.length - 1] ?? 1;

  const x = useMemo(() => linearScale([0, tEnd], [M.left, M.left + innerW]), [tEnd, innerW]);
  const y = useMemo(() => linearScale([0, yMax], [M.top + innerH, M.top]), [yMax, innerH]);
  const xTicks = useMemo(() => niceTicks(0, tEnd, Math.max(3, Math.floor(innerW / 90))), [tEnd, innerW]);
  const yTicks = useMemo(() => niceTicks(0, yMax, 5), [yMax]);
  const paths = useMemo(() => series.map((s) => linePath(time, s.values, x, y)), [series, time, x, y]);

  const inspectTime = hoverTime ?? cursorTime ?? null;
  const inspectIdx = inspectTime === null ? null : nearestIndex(time, inspectTime);

  // The interaction overlay covers exactly the plot area, so its width maps linearly to [0, tEnd].
  const timeFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
    return Math.min(Math.max(frac * tEnd, 0), tEnd);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const t = timeFromPointer(e);
    setHoverTime(t);
    if (dragging && onSeek) onSeek(t);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onSeek(timeFromPointer(e));
  };
  const endDrag = () => setDragging(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const base = hoverTime ?? cursorTime ?? 0;
    const step = e.shiftKey ? 10 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = base + step;
    else if (e.key === 'ArrowLeft') next = base - step;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tEnd;
    else if ((e.key === 'Enter' || e.key === ' ') && onSeek) {
      e.preventDefault();
      onSeek(base);
      return;
    }
    if (next !== null) {
      e.preventDefault();
      setHoverTime(Math.min(Math.max(next, 0), tEnd));
    }
  };

  const revealX = revealUpTo !== undefined ? x(Math.min(Math.max(revealUpTo, 0), tEnd)) : null;
  const rows = useMemo(() => tableRows(time, series, tableEvery), [time, series, tableEvery]);
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;

  const tooltipLeft = inspectIdx !== null ? x(time[inspectIdx] ?? 0) : 0;
  const tooltipFlip = tooltipLeft > w * 0.62;

  return (
    <figure className="chart" aria-labelledby={titleId}>
      <figcaption className={hideCaption ? 'visually-hidden' : 'chart__caption'}>
        <span id={titleId} className="chart__title">
          {title}
        </span>
        {description && (
          <span id={descId} className="chart__desc">
            {description}
          </span>
        )}
      </figcaption>

      <ul className="chart-legend" aria-label="Legend">
        {series.map((s) => (
          <li key={s.id} className="chart-legend__item">
            <svg width="26" height="10" aria-hidden="true">
              <line
                x1="1"
                y1="5"
                x2="25"
                y2="5"
                stroke={s.color}
                strokeWidth={s.strokeWidth ?? 2}
                strokeDasharray={s.dash || undefined}
                strokeLinecap="round"
              />
            </svg>
            <span>{s.label}</span>
            {inspectIdx !== null && (
              <span className="chart-legend__value num">{formatValue(s.values[inspectIdx] ?? 0)}</span>
            )}
          </li>
        ))}
      </ul>

      <div className="chart__plot" ref={wrapRef}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            {revealX !== null && (
              <clipPath id={`${uid}-reveal`}>
                <rect x={0} y={0} width={Math.max(revealX, 0)} height={height} />
              </clipPath>
            )}
          </defs>

          {/* Grid + axes */}
          <g className="chart__grid" aria-hidden="true">
            {yTicks.map((v) => (
              <g key={`y${v}`}>
                <line x1={M.left} x2={M.left + innerW} y1={y(v)} y2={y(v)} />
                <text x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="chart__tick">
                  {formatValue(v)}
                </text>
              </g>
            ))}
            {xTicks.map((v) => (
              <g key={`x${v}`}>
                <line x1={x(v)} x2={x(v)} y1={M.top} y2={M.top + innerH} className="chart__vgrid" />
                <text x={x(v)} y={M.top + innerH + 18} textAnchor="middle" className="chart__tick">
                  {v}
                </text>
              </g>
            ))}
            <line x1={M.left} x2={M.left + innerW} y1={M.top + innerH} y2={M.top + innerH} className="chart__axis" />
            <text x={M.left + innerW / 2} y={height - 4} textAnchor="middle" className="chart__axis-label">
              {xLabel}
            </text>
            <text
              transform={`translate(13 ${M.top + innerH / 2}) rotate(-90)`}
              textAnchor="middle"
              className="chart__axis-label"
            >
              {yLabel}
            </text>
          </g>

          {referenceLines.map((r) => (
            <g key={r.label} className="chart__ref" aria-hidden="true">
              <line x1={M.left} x2={M.left + innerW} y1={y(r.value)} y2={y(r.value)} />
              <text x={M.left + innerW - 4} y={y(r.value) - 6} textAnchor="end">
                {r.label}
              </text>
            </g>
          ))}

          {/* Series: faint full curve + bright revealed portion */}
          <g aria-hidden="true">
            {series.map((s, k) => (
              <g key={s.id}>
                <path
                  d={paths[k]}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2}
                  strokeDasharray={s.dash || undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  opacity={revealX !== null ? 0.22 : 1}
                />
                {revealX !== null && (
                  <path
                    d={paths[k]}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.strokeWidth ?? 2}
                    strokeDasharray={s.dash || undefined}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    clipPath={`url(#${uid}-reveal)`}
                  />
                )}
              </g>
            ))}
          </g>

          {markers.map((m) => (
            <g key={m.label} className="chart__marker" aria-hidden="true">
              <line x1={x(m.time)} x2={x(m.time)} y1={M.top} y2={M.top + innerH} />
              <text x={x(m.time) + 5} y={M.top + 11}>
                {m.label}
              </text>
            </g>
          ))}

          {/* Playback cursor */}
          {cursorTime !== undefined && (
            <g className="chart__cursor" aria-hidden="true">
              <line x1={x(cursorTime)} x2={x(cursorTime)} y1={M.top} y2={M.top + innerH} />
            </g>
          )}

          {/* Inspection guide + points */}
          {inspectIdx !== null && (
            <g aria-hidden="true">
              {hoverTime !== null && (
                <line
                  className="chart__hover"
                  x1={x(time[inspectIdx] ?? 0)}
                  x2={x(time[inspectIdx] ?? 0)}
                  y1={M.top}
                  y2={M.top + innerH}
                />
              )}
              {series.map((s) => (
                <circle
                  key={s.id}
                  cx={x(time[inspectIdx] ?? 0)}
                  cy={y(s.values[inspectIdx] ?? 0)}
                  r={3.5}
                  fill="var(--bg)"
                  stroke={s.color}
                  strokeWidth={2}
                />
              ))}
            </g>
          )}

        </svg>

        {/* Interaction surface: an HTML overlay (not inside the decorative SVG) so it can be a focusable slider. */}
        <div
          className={`chart__hit${onSeek ? ' is-seekable' : ''}`}
          style={{
            left: `${(M.left / w) * 100}%`,
            width: `${(innerW / w) * 100}%`,
            top: M.top,
            height: innerH,
          }}
          tabIndex={0}
          role="slider"
          aria-label={`Inspect ${title}. Use left and right arrow keys to move by one day, shift for ten days${onSeek ? ', Enter to jump the simulation here' : ''}.`}
          aria-describedby={description ? descId : undefined}
          aria-valuemin={0}
          aria-valuemax={Math.round(tEnd)}
          aria-valuenow={Math.round(inspectTime ?? 0)}
          aria-valuetext={
            inspectIdx !== null
              ? `Day ${Math.round(time[inspectIdx] ?? 0)}: ${series
                  .map((s) => `${s.label} ${formatValue(s.values[inspectIdx] ?? 0)}`)
                  .join(', ')}`
              : 'No point selected'
          }
          onPointerMove={onPointerMove}
          onPointerLeave={() => {
            setHoverTime(null);
            endDrag();
          }}
          onPointerDown={onPointerDown}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
          onBlur={() => setHoverTime(null)}
        />

        {hoverTime !== null && inspectIdx !== null && (
          <div
            className="chart-tooltip"
            style={{
              left: `${(tooltipLeft / w) * 100}%`,
              transform: tooltipFlip ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
            }}
            aria-hidden="true"
          >
            <div className="chart-tooltip__day num">Day {(time[inspectIdx] ?? 0).toFixed(time[inspectIdx]! % 1 ? 2 : 0)}</div>
            {series.map((s) => (
              <div key={s.id} className="chart-tooltip__row">
                <span className="chart-tooltip__swatch" style={{ background: s.color }} />
                <span>{s.label}</span>
                <span className="num">{formatValue(s.values[inspectIdx] ?? 0)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <details className="disclosure chart__table">
        <summary>Data table</summary>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">{title}: values every {tableEvery} days</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {series.map((s) => (
                  <th key={s.id} scope="col" className="num">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}>
                  <th scope="row" className="num">
                    {r.day}
                  </th>
                  {r.values.map((v, k) => (
                    <td key={series[k]?.id ?? k} className="num">
                      {formatValue(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
