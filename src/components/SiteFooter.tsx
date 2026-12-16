import { Link, ROUTES } from '../lib/router';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p className="small faint">
          EpiLab is an educational simulation of a <strong>fictional</strong> population. It does not model any real
          disease and must not be used for forecasting, public-health or clinical decisions.
        </p>
        <nav aria-label="Footer" className="cluster small">
          <Link to={ROUTES.methods}>Methods</Link>
          <Link to={ROUTES.about}>About &amp; disclaimer</Link>
        </nav>
      </div>
    </footer>
  );
}
