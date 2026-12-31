import { Link } from 'react-router-dom';
import { EnvelopeSimple } from '@phosphor-icons/react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>A public library of Persian colors, for people who know lajvard from plain blue.</p>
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
          <Link to="/contact">Contact us</Link>
        </div>
        <div className="footer-col">
          <h3>Good to know</h3>
          <Link to="/colors">Every color is public</Link>
          <Link to="/palettes">Palettes are free to use</Link>
          <Link to="/generator">No account needed to generate</Link>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} Raangi</span>
        <div className="footer-contact">
          <Link to="/credits" className="footer-credits">
            Contribution
          </Link>
          <a
            className="footer-contact-icon"
            href="mailto:parsab71@gmail.com"
            aria-label="Email Raangi"
          >
            <EnvelopeSimple size={18} weight="bold" aria-hidden="true" />
          </a>
        </div>
        <span className="footer-note">
          <i aria-hidden="true" /> Made for color lovers everywhere
        </span>
      </div>
    </footer>
  );
}
