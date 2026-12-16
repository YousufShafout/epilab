import { useEffect, useRef } from 'react';
import { ROUTES, useRoute } from './lib/router';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { LandingPage } from './pages/LandingPage';
import { LabPage } from './pages/LabPage';
import { ComparePage } from './pages/ComparePage';
import { LearnPage } from './pages/LearnPage';
import { MethodsPage } from './pages/MethodsPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ErrorBoundary } from './components/ErrorBoundary';

const PAGES: Record<string, { title: string; render: () => React.ReactNode }> = {
  [ROUTES.home]: { title: 'Epidemiological Simulation Laboratory', render: () => <LandingPage /> },
  [ROUTES.lab]: { title: 'Laboratory', render: () => <LabPage /> },
  [ROUTES.compare]: { title: 'Compare scenarios', render: () => <ComparePage /> },
  [ROUTES.learn]: { title: 'Learn', render: () => <LearnPage /> },
  [ROUTES.methods]: { title: 'Mathematics & methods', render: () => <MethodsPage /> },
  [ROUTES.about]: { title: 'About', render: () => <AboutPage /> },
};

export function App() {
  const path = useRoute();
  const page = PAGES[path];
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    document.title = page ? `${page.title} · EpiLab` : 'Page not found · EpiLab';
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // On client-side navigation: reset scroll and move focus to the new page for screen-reader users.
    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [path, page]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader currentPath={path} />
      <main id="main" ref={mainRef} tabIndex={-1} className="site-main">
        <ErrorBoundary resetKey={path}>{page ? page.render() : <NotFoundPage />}</ErrorBoundary>
      </main>
      <SiteFooter />
    </>
  );
}
