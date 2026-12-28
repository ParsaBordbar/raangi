import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CaretDown,
  GearSix,
  List,
  Moon,
  Plus,
  SignOut,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { currentUrl, signInPath } from '../lib/auth';
import { avatarPalette, initials } from '../lib/color';
import { animateEntrance } from '../lib/motion';
import { Logo } from './Logo';

const LINKS = [
  { to: '/generator', label: 'Generator' },
  { to: '/palettes', label: 'Palettes' },
  { to: '/colors', label: 'Colors' },
];

function useDesktopLayout() {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 981px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 981px)');
    const update = () => setDesktop(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return desktop;
}

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const desktop = useDesktopLayout();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  const showProfileMenu = desktop && profileOpen;

  useEffect(() => {
    if (!showProfileMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setProfileOpen(false);
        profileTriggerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showProfileMenu]);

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
    const stopMotion = animateEntrance(menu, '.mobile-menu-link');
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
      stopMotion();
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
      toggle?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setProfileOpen(false);
    setMenuOpen(false);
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
  const avatar = user && (
    <span
      className="avatar avatar-sm"
      style={{ background: avatarBg, color: avatarFg }}
      aria-hidden="true"
    >
      {initials(user.name)}
    </span>
  );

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
                  <span className="nav-add-label">Add color</span>
                </Link>
                {desktop ? (
                  <div className="nav-profile" ref={profileRef}>
                    <button
                      ref={profileTriggerRef}
                      type="button"
                      className="nav-user"
                      aria-label={`Account menu for ${user.name}`}
                      aria-haspopup="menu"
                      aria-expanded={showProfileMenu}
                      aria-controls="profile-dropdown"
                      onClick={() => setProfileOpen((open) => !open)}
                    >
                      {avatar}
                      <span className="nav-username">@{user.username}</span>
                      <CaretDown size={12} weight="bold" className="nav-profile-caret" aria-hidden="true" />
                    </button>
                    {showProfileMenu && (
                      <div
                        id="profile-dropdown"
                        className="profile-dropdown"
                        role="menu"
                        aria-label="Account"
                      >
                        <div className="profile-dropdown-head">
                          <strong>{user.name}</strong>
                          <small>@{user.username}</small>
                        </div>
                        <Link
                          to={`/u/${user.username}`}
                          role="menuitem"
                          className="profile-dropdown-item"
                          onClick={() => setProfileOpen(false)}
                        >
                          Your profile
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                        <div className="profile-dropdown-visual" aria-hidden="true">
                          <span className="profile-dropdown-row">
                            <Moon size={17} />
                            <span>Dark Mode</span>
                            <span className="visual-switch" />
                          </span>
                          <span className="profile-dropdown-row">
                            <GearSix size={17} />
                            <span>Settings</span>
                            <ArrowUpRight size={14} />
                          </span>
                        </div>
                        <div className="profile-dropdown-sep" />
                        <button
                          type="button"
                          role="menuitem"
                          className="profile-dropdown-signout"
                          onClick={handleSignOut}
                        >
                          <SignOut size={17} aria-hidden="true" />
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to={`/u/${user.username}`}
                    className="nav-user nav-user-compact"
                    aria-label={`Your profile, ${user.name}`}
                  >
                    {avatar}
                  </Link>
                )}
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
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className="mobile-menu-link"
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
                <button type="button" className="btn btn-danger btn-block mobile-menu-signout" onClick={handleSignOut}>
                  <SignOut size={18} aria-hidden="true" />
                  Sign Out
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
