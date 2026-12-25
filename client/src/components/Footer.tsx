import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>A public color library for people who notice the difference between blue and blue.</p>
        </div>
        <div className="footer-col">
          <h3>Play</h3>
          <Link to="/generator">Palette generator</Link>
          <Link to="/palettes">Explore palettes</Link>
          <Link to="/colors">Browse colors</Link>
        </div>
        <div className="footer-col">
          <h3>Community</h3>
          <Link to="/colors?add=1">Add a color</Link>
          <Link to="/auth?mode=signup">Create a profile</Link>
          <Link to="/u/demo">Demo profile</Link>
        </div>
        <div className="footer-col">
          <h3>Good to know</h3>
          <Link to="/colors">Every color is public</Link>
          <Link to="/palettes">Palettes are free to use</Link>
          <Link to="/generator">No account needed to generate</Link>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} Perisan Colors</span>
        <span className="footer-note">
          <i aria-hidden="true" /> Made for color lovers everywhere
        </span>
      </div>
    </footer>
  );
}
