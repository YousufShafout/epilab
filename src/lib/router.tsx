/**
 * A deliberately tiny History-API router (no dependency).
 * The app has six flat routes, so a full routing library would be overkill.
 * `vercel.json` rewrites every path to index.html so deep links work.
 */
import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';

export const ROUTES = {
  home: '/',
  lab: '/lab',
  compare: '/compare',
  learn: '/learn',
  methods: '/methods',
  about: '/about',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

const NAV_EVENT = 'epilab:navigate';

function subscribe(callback: () => void): () => void {
  window.addEventListener('popstate', callback);
  window.addEventListener(NAV_EVENT, callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener(NAV_EVENT, callback);
  };
}

function normalise(path: string): string {
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path;
}

const getPath = () => normalise(window.location.pathname);

export function useRoute(): string {
  return useSyncExternalStore(subscribe, getPath, () => '/');
}

export function navigate(to: string): void {
  const [path, hash] = to.split('#');
  if (normalise(path ?? '/') === getPath() && !hash) {
    window.scrollTo({ top: 0 });
    return;
  }
  window.history.pushState({}, '', to);
  window.dispatchEvent(new Event(NAV_EVENT));
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

export function Link({ to, onClick, ...rest }: LinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handleClick} {...rest} />;
}
