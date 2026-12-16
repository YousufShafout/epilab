import { Link, ROUTES } from '../lib/router';

export function NotFoundPage() {
  return (
    <div className="container page-head" style={{ paddingBottom: 'var(--s-8)' }}>
      <p className="eyebrow">Error 404</p>
      <h1>This page is not part of the laboratory</h1>
      <p className="lede">The address may be mistyped, or the page may have moved.</p>
      <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
        <Link to={ROUTES.home} className="btn">Go to the start</Link>
        <Link to={ROUTES.lab} className="btn btn--primary">Open the laboratory</Link>
      </div>
    </div>
  );
}
