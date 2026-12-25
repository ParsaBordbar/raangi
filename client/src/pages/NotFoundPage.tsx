import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@phosphor-icons/react';
import { usePageTitle } from '../lib/hooks';

export function NotFoundPage() {
  usePageTitle('Page not found — Perisan Colors');

  return (
    <div className="not-found">
      <div className="shell">
        <div className="not-found-inner rise">
          <div className="not-found-bars" aria-hidden="true">
            <span style={{ background: '#2F5BFF' }} />
            <span style={{ background: '#FF8A6E' }} />
            <span style={{ background: '#F6D565' }} />
            <span style={{ background: '#A9E8C5' }} />
            <span style={{ background: '#101014' }} />
          </div>
          <p className="not-found-code display">404</p>
          <h1 className="display">This shade isn't in the library.</h1>
          <p>The page may have moved, or the link picked up a little too much color. Let's get you back.</p>
          <div className="state-actions">
            <Link to="/" className="btn btn-primary btn-lg">
              Back to home
              <span className="btn-chip" aria-hidden="true">
                <ArrowUpRight size={16} weight="bold" />
              </span>
            </Link>
            <Link to="/colors" className="btn btn-ghost btn-lg">
              Browse colors
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
