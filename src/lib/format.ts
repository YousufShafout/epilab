const intFmt = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

/** Whole people (the model is continuous, so values are rounded for display). */
export function formatPeople(x: number): string {
  return intFmt.format(Math.round(x));
}

export function formatPercent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function formatDay(day: number, digits = 0): string {
  return `Day ${day.toFixed(digits)}`;
}

export function formatNumber(x: number, digits = 2): string {
  return x.toFixed(digits);
}

/** Largest-remainder rounding: integers proportional to `values` that sum exactly to `total`. */
export function apportion(values: readonly number[], total: number): number[] {
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / sum) * total);
  const floors = exact.map(Math.floor);
  let remaining = total - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, idx) => ({ idx, rem: v - Math.floor(v) }))
    .sort((a, b) => b.rem - a.rem || a.idx - b.idx);
  for (const { idx } of order) {
    if (remaining <= 0) break;
    floors[idx] = (floors[idx] ?? 0) + 1;
    remaining--;
  }
  return floors;
}
