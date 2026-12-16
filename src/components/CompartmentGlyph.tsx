import type { CompartmentKey } from '../lib/compartments';
import { COMPARTMENT_BY_KEY } from '../lib/compartments';

interface Props {
  compartment: CompartmentKey;
  size?: number;
  /** Draw the "immune at start" variant of R (hollow square). */
  immuneAtStart?: boolean;
  className?: string;
}

/** The redundant shape encoding for a compartment: S ring, I diamond, R square. */
export function CompartmentGlyph({ compartment, size = 12, immuneAtStart = false, className }: Props) {
  const c = COMPARTMENT_BY_KEY[compartment];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flex: 'none' }}
    >
      {c.shape === 'ring' && <circle cx="6" cy="6" r="4.2" fill="none" stroke={c.color} strokeWidth="1.8" />}
      {c.shape === 'diamond' && <path d="M6 0.6 L11.4 6 L6 11.4 L0.6 6 Z" fill={c.color} />}
      {c.shape === 'square' &&
        (immuneAtStart ? (
          <rect x="1.8" y="1.8" width="8.4" height="8.4" rx="1" fill="none" stroke={c.color} strokeWidth="1.8" />
        ) : (
          <rect x="1.5" y="1.5" width="9" height="9" rx="1.2" fill={c.color} />
        ))}
    </svg>
  );
}

/** The project mark: the three compartment shapes in sequence S → I → R. */
export function EpiLabMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size * 2.1} height={size} viewBox="0 0 42 20" aria-hidden="true" focusable="false">
      <circle cx="8" cy="10" r="6" fill="none" stroke="var(--c-s)" strokeWidth="2.4" />
      <path d="M21 3 L28 10 L21 17 L14 10 Z" fill="var(--c-i)" />
      <rect x="29" y="4" width="12" height="12" rx="1.5" fill="var(--c-r)" />
    </svg>
  );
}
