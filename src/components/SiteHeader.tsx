import { useEffect, useState } from 'react';
import { Link, ROUTES } from '../lib/router';
import { EpiLabMark } from './CompartmentGlyph';

const NAV = [
  { to: ROUTES.lab, label: 'Laboratory' },
  { to: ROUTES.compare, label: 'Compare' },
  { to: ROUTES.learn, label: 'Learn' },
  { to: ROUTES.methods, label: 'Methods' },
  { to: ROUTES.about, label: 'About' },
];

export function SiteHeader({ currentPath }: { currentPath: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [currentPath]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to={ROUTES.home} className="brand" aria-label="EpiLab home">
          <EpiLabMark size={18} />
          <span className="brand__name">EpiLab</span>
        </Link>
        <button
          type="button"
          className="btn btn--ghost btn--icon nav-toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            {open ? (
              <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.6" />
            ) : (
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" />
            )}
          </svg>
        </button>
        <nav id="primary-nav" aria-label="Primary" className={`site-nav${open ? ' is-open' : ''}`}>
          <ul>
            {NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="site-nav__link"
                  aria-current={currentPath === item.to ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
