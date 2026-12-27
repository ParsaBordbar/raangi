import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, List, Plus, SignOut, X } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { currentUrl, signInPath } from '../lib/auth';
import { avatarPalette, initials } from '../lib/color';
import { Logo } from './Logo';

const LINKS = [
  { to: '/generator', label: 'Generator' },
  { to: '/palettes', label: 'Palettes' },
  { to: '/colors', label: 'Colors' },
];

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = menuRef.current;
    const toggle = toggleRef.current;
    const focusable = () =>
      menu
        ? Array.from(
            menu.querySelectorAll<HTMLElement>(
              'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !menu?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !menu?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
      toggle?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    try {
      await logout();
      toast('Signed out. See you soon.', 'success');
      navigate('/');
    } catch {
      toast('Could not sign out. Try again.', 'error');
    }
  };

  const signInTo = signInPath(currentUrl(location));
  const [avatarBg, avatarFg] = user ? avatarPalette(user.username) : ['#2F5BFF', '#FFFFFF'];

  return (
    <>
      <header className="site-header">
        <div className="shell nav-shell">
          <Logo />

          <nav className="nav-links" aria-label="Primary">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            {loading ? (
              <span className="nav-loading skeleton" aria-hidden="true" />
            ) : user ? (
              <>
                <Link to="/colors?add=1" className="btn btn-primary btn-sm nav-add">
                  <Plus size={16} weight="bold" aria-hidden="true" />
                  Add color
                </Link>
                <Link
                  to={`/u/${user.username}`}
                  className="nav-user"
                  aria-label={`Your profile, ${user.name}`}
                >
                  <span
                    className="avatar avatar-sm"
                    style={{ background: avatarBg, color: avatarFg }}
                    aria-hidden="true"
                  >
                    {initials(user.name)}
                  </span>
                  <span className="nav-username">@{user.username}</span>
                </Link>
                <button
                  type="button"
                  className="icon-btn nav-signout"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <SignOut size={19} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link to={signInTo} className="nav-signin">
                  Sign in
                </Link>
                <Link to="/auth?mode=signup" className="btn btn-primary btn-sm">
                  Join free
                  <span className="btn-chip" aria-hidden="true">
                    <ArrowUpRight size={14} weight="bold" />
                  </span>
                </Link>
              </>
            )}
            <button
              ref={toggleRef}
              type="button"
              className="icon-btn nav-menu-toggle"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <List size={24} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={menuRef}
          id="mobile-menu"
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
        >
          <div className="shell mobile-menu-top">
            <Logo onClick={() => setMenuOpen(false)} />
            <button
              ref={closeRef}
              type="button"
              className="icon-btn"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          <nav className="mobile-menu-links" aria-label="Mobile primary">
            {LINKS.map((link, index) => (
              <NavLink
                key={link.to}
                to={link.to}
                className="mobile-menu-link"
                style={{ animationDelay: `${80 + index * 70}ms` }}
                onClick={() => setMenuOpen(false)}
              >
                <span>{link.label}</span>
                <ArrowUpRight size={26} aria-hidden="true" />
              </NavLink>
            ))}
          </nav>
          <div className="shell mobile-menu-actions">
            {user ? (
              <>
                <Link
                  to={`/u/${user.username}`}
                  className="mobile-account"
                  onClick={() => setMenuOpen(false)}
                >
                  <span
                    className="avatar"
                    style={{ background: avatarBg, color: avatarFg }}
                    aria-hidden="true"
                  >
                    {initials(user.name)}
                  </span>
                  <span>
                    <strong>{user.name}</strong>
                    <small>@{user.username}</small>
                  </span>
                </Link>
                <Link to="/colors?add=1" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)}>
                  <Plus size={18} weight="bold" aria-hidden="true" />
                  Add a color
                </Link>
                <button type="button" className="btn btn-ghost btn-block" onClick={handleSignOut}>
                  <SignOut size={18} aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/auth?mode=signup" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)}>
                  Join free
                </Link>
                <Link to={signInTo} className="btn btn-ghost btn-block" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
