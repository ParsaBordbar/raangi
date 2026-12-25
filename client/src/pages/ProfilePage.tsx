import { useCallback, useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, PencilSimple, Plus } from '@phosphor-icons/react';
import type { ColorItem, PaletteItem, ProfileResponse } from '../types';
import { api, ApiError } from '../lib/api';
import { avatarPalette, errorMessage, formatMonthYear, initials } from '../lib/color';
import { usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PaletteCard } from '../components/PaletteCard';
import { PaletteDetailDialog } from '../components/PaletteDetailDialog';
import { ColorCard } from '../components/ColorCard';
import { ColorDetailDialog } from '../components/ColorDetailDialog';
import { AddColorDialog } from '../components/AddColorDialog';
import { EditProfileDialog } from '../components/EditProfileDialog';
import { Reveal } from '../components/Reveal';

type ProfileTab = 'palettes' | 'colors';

export function ProfilePage() {
  const { username = '' } = useParams();
  const cleanUsername = username.toLowerCase();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const tabParam = searchParams.get('tab');
  const tab: ProfileTab = tabParam === 'colors' ? 'colors' : 'palettes';

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [activePalette, setActivePalette] = useState<PaletteItem | null>(null);
  const [activeColor, setActiveColor] = useState<ColorItem | null>(null);
  const [paletteLikeBusy, setPaletteLikeBusy] = useState<number | null>(null);
  const [colorLikeBusy, setColorLikeBusy] = useState<string | null>(null);

  const isOwn = Boolean(user && user.username.toLowerCase() === cleanUsername);

  usePageTitle(
    profile
      ? `${profile.user.name} (@${profile.user.username}) — Perisan Colors`
      : 'Profile — Perisan Colors'
  );

  const updateTab = useCallback(
    (next: ProfileTab) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('tab', next);
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    setProfile(null);
    setActivePalette(null);
    setActiveColor(null);
  }, [cleanUsername]);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    setLoading(true);
    setError('');
    setNotFound(false);
    api
      .getProfile(cleanUsername, controller.signal)
      .then((data) => {
        if (!alive) return;
        setProfile(data);
        // Profiles with colors but no palettes should open on the tab that has content.
        if (!tabParam && data.palettes.length === 0 && data.colors.length > 0) {
          updateTab('colors');
        }
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error).name === 'AbortError') return;
        setProfile(null);
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
    // Tab changes stay local; only a different profile or an explicit reload refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanUsername, reloadKey, updateTab]);

  const signInForAction = (message: string) => {
    toast(message, 'info');
    navigate(
      `/auth?mode=signin&next=${encodeURIComponent(`${location.pathname}${location.search}`)}`
    );
  };

  const updatePaletteEverywhere = useCallback((next: PaletteItem) => {
    setProfile((current) =>
      current
        ? { ...current, palettes: current.palettes.map((item) => (item.id === next.id ? next : item)) }
        : current
    );
    setActivePalette((current) => (current && current.id === next.id ? next : current));
  }, []);

  const updateColorEverywhere = useCallback((next: ColorItem) => {
    setProfile((current) =>
      current
        ? { ...current, colors: current.colors.map((item) => (item.hex === next.hex ? next : item)) }
        : current
    );
    setActiveColor((current) => (current && current.hex === next.hex ? next : current));
  }, []);

  const handlePaletteLike = async (palette: PaletteItem) => {
    if (!user) {
      signInForAction('Sign in to love palettes.');
      return;
    }
    setPaletteLikeBusy(palette.id);
    try {
      const result = await api.likePalette(palette.id);
      updatePaletteEverywhere({ ...palette, likes: result.likes, likedByMe: result.liked });
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setPaletteLikeBusy(null);
    }
  };

  const handleColorLike = async (color: ColorItem) => {
    if (!user) {
      signInForAction('Sign in to love colors.');
      return;
    }
    setColorLikeBusy(color.hex);
    try {
      const result = await api.likeColor(color.hex);
      updateColorEverywhere({ ...color, likes: result.likes, likedByMe: result.liked });
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setColorLikeBusy(null);
    }
  };

  const handlePaletteDeleted = () => {
    setActivePalette(null);
    setReloadKey((key) => key + 1);
  };

  const handleColorDeleted = () => {
    setActiveColor(null);
    setReloadKey((key) => key + 1);
  };

  const handleColorCreated = (color: ColorItem) => {
    setAddOpen(false);
    setActiveColor(color);
    updateTab('colors');
    setReloadKey((key) => key + 1);
  };

  const handleTabKeys = (event: ReactKeyboardEvent<HTMLButtonElement>, current: ProfileTab) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next: ProfileTab = current === 'palettes' ? 'colors' : 'palettes';
    updateTab(next);
    document.getElementById(`profile-tab-${next}`)?.focus();
  };

  if (loading && !profile) {
    return (
      <div className="profile-page">
        <div className="shell profile-loading" aria-busy="true" aria-label="Loading profile">
          <div className="profile-card">
            <div className="skeleton skeleton-ribbon" />
            <div className="profile-main">
              <div className="skeleton skeleton-avatar" />
              <div className="profile-id">
                <div className="skeleton skeleton-line skeleton-line-title" />
                <div className="skeleton skeleton-line skeleton-line-short" />
                <div className="skeleton skeleton-line" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || error || !profile) {
    return (
      <div className="profile-page">
        <div className="shell profile-missing">
          <div className="state-panel">
            <p className="missing-code display">{notFound ? '404' : 'Oops'}</p>
            <h1>{notFound ? `We couldn't find @${cleanUsername}.` : "We couldn't load this profile."}</h1>
            <p>
              {notFound
                ? 'That profile may have moved, or the link might have a typo. Plenty of color elsewhere.'
                : error}
            </p>
            <div className="state-actions">
              {notFound ? (
                <>
                  <Link to="/colors" className="btn btn-primary">
                    Browse colors
                  </Link>
                  <Link to="/palettes" className="btn btn-ghost">
                    Explore palettes
                  </Link>
                </>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [avatarBg, avatarFg] = avatarPalette(profile.user.username);
  const { stats } = profile.user;
  const activeList = tab === 'palettes' ? profile.palettes : profile.colors;

  return (
    <div className="profile-page">
      <section className="profile-head">
        <div className="shell">
          <div className="profile-card rise">
            <div className="profile-ribbon" aria-hidden="true">
              <span style={{ background: '#2F5BFF' }} />
              <span style={{ background: '#FF8A6E' }} />
              <span style={{ background: '#F6D565' }} />
              <span style={{ background: '#A9E8C5' }} />
              <span style={{ background: '#101014' }} />
            </div>
            <div className="profile-main">
              <span className="avatar avatar-xl" style={{ background: avatarBg, color: avatarFg }} aria-hidden="true">
                {initials(profile.user.name)}
              </span>
              <div className="profile-id">
                <h1 className="profile-name display">{profile.user.name}</h1>
                <p className="profile-handle">
                  @{profile.user.username}
                  <span className="dot-sep" aria-hidden="true">
                    ·
                  </span>
                  Collecting since {formatMonthYear(profile.user.createdAt)}
                </p>
                {profile.user.bio ? (
                  <p className="profile-bio">{profile.user.bio}</p>
                ) : (
                  <p className="profile-bio is-empty">No bio yet — just good colors.</p>
                )}
              </div>
              {isOwn && (
                <div className="profile-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setEditOpen(true)}>
                    <PencilSimple size={16} aria-hidden="true" />
                    Edit profile
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                    <Plus size={17} weight="bold" aria-hidden="true" />
                    Add color
                  </button>
                </div>
              )}
            </div>

            <dl className="profile-stats">
              <div>
                <dt>Colors shared</dt>
                <dd>{stats.colors}</dd>
              </div>
              <div>
                <dt>Palettes shared</dt>
                <dd>{stats.palettes}</dd>
              </div>
              <div>
                <dt>Loves received</dt>
                <dd>{stats.likes}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="profile-content" aria-label="Shared work">
        <div className="shell">
          <div className="profile-tabs" role="tablist" aria-label="Profile collections">
            <button
              type="button"
              id="profile-tab-palettes"
              role="tab"
              aria-selected={tab === 'palettes'}
              aria-controls="profile-panel"
              tabIndex={tab === 'palettes' ? 0 : -1}
              className={`profile-tab${tab === 'palettes' ? ' is-active' : ''}`}
              onClick={() => updateTab('palettes')}
              onKeyDown={(event) => handleTabKeys(event, 'palettes')}
            >
              Palettes
              <span className="profile-tab-count">{profile.palettes.length}</span>
            </button>
            <button
              type="button"
              id="profile-tab-colors"
              role="tab"
              aria-selected={tab === 'colors'}
              aria-controls="profile-panel"
              tabIndex={tab === 'colors' ? 0 : -1}
              className={`profile-tab${tab === 'colors' ? ' is-active' : ''}`}
              onClick={() => updateTab('colors')}
              onKeyDown={(event) => handleTabKeys(event, 'colors')}
            >
              Colors
              <span className="profile-tab-count">{profile.colors.length}</span>
            </button>
          </div>

          <div
            id="profile-panel"
            role="tabpanel"
            aria-labelledby={`profile-tab-${tab}`}
            className="profile-panel"
          >
            {activeList.length === 0 ? (
              <div className="state-panel state-empty profile-empty">
                <div className="empty-swatches" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                {tab === 'palettes' ? (
                  <>
                    <h2>{isOwn ? 'Your palette shelf is waiting.' : `${profile.user.name} hasn't shared a palette yet.`}</h2>
                    <p>
                      {isOwn
                        ? 'Build a palette in the generator and save it to your profile. It will show up here for anyone to enjoy.'
                        : 'Check back soon, or explore the palettes already on the wall.'}
                    </p>
                    {isOwn ? (
                      <Link to="/generator" className="btn btn-primary">
                        Open generator
                        <span className="btn-chip" aria-hidden="true">
                          <ArrowUpRight size={15} weight="bold" />
                        </span>
                      </Link>
                    ) : (
                      <Link to="/palettes" className="btn btn-primary">
                        Explore palettes
                        <span className="btn-chip" aria-hidden="true">
                          <ArrowUpRight size={15} weight="bold" />
                        </span>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <h2>{isOwn ? 'No colors on your shelf yet.' : `${profile.user.name} hasn't shared a color yet.`}</h2>
                    <p>
                      {isOwn
                        ? 'Add a shade you love and it will go public instantly, credited to your profile.'
                        : 'Explore the public library in the meantime — every shade is free to use.'}
                    </p>
                    {isOwn ? (
                      <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                        <Plus size={17} weight="bold" aria-hidden="true" />
                        Add your first color
                      </button>
                    ) : (
                      <Link to="/colors" className="btn btn-primary">
                        Browse colors
                        <span className="btn-chip" aria-hidden="true">
                          <ArrowUpRight size={15} weight="bold" />
                        </span>
                      </Link>
                    )}
                  </>
                )}
              </div>
            ) : tab === 'palettes' ? (
              <div className="palette-grid">
                {profile.palettes.map((palette, index) => (
                  <Reveal key={palette.id} delay={(index % 3) * 60}>
                    <PaletteCard
                      palette={palette}
                      height="clamp(190px, 18vw, 228px)"
                      onOpen={() => setActivePalette(palette)}
                      onLike={() => handlePaletteLike(palette)}
                      likeBusy={paletteLikeBusy === palette.id}
                    />
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="color-grid">
                {profile.colors.map((color, index) => (
                  <Reveal key={color.hex} delay={(index % 4) * 50}>
                    <ColorCard
                      color={color}
                      onOpen={() => setActiveColor(color)}
                      onLike={() => handleColorLike(color)}
                      likeBusy={colorLikeBusy === color.hex}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {activePalette && (
        <PaletteDetailDialog
          palette={activePalette}
          onClose={() => setActivePalette(null)}
          onChanged={updatePaletteEverywhere}
          onDeleted={handlePaletteDeleted}
        />
      )}

      {activeColor && (
        <ColorDetailDialog
          color={activeColor}
          onClose={() => setActiveColor(null)}
          onChanged={updateColorEverywhere}
          onDeleted={handleColorDeleted}
        />
      )}

      {editOpen && user && (
        <EditProfileDialog
          user={user}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            setReloadKey((key) => key + 1);
          }}
        />
      )}

      {addOpen && (
        <AddColorDialog
          onClose={() => setAddOpen(false)}
          onCreated={handleColorCreated}
        />
      )}
    </div>
  );
}
