import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Plus } from '@phosphor-icons/react';
import type { ColorItem, Meta, PaletteItem } from '../types';
import { api } from '../lib/api';
import { avatarPalette, errorMessage, initials } from '../lib/color';
import { GEN_MODES } from '../lib/generator';
import { usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PaletteGenerator } from '../components/PaletteGenerator';
import { PaletteCard } from '../components/PaletteCard';
import { PaletteDetailDialog } from '../components/PaletteDetailDialog';
import { Reveal } from '../components/Reveal';

const MOSAIC = [
  { cls: 'mosaic-a', height: 'clamp(236px, 25vw, 300px)' },
  { cls: 'mosaic-b', height: 'clamp(236px, 25vw, 300px)' },
  { cls: 'mosaic-c', height: 'clamp(200px, 18.5vw, 224px)' },
  { cls: 'mosaic-c', height: 'clamp(200px, 18.5vw, 224px)' },
  { cls: 'mosaic-c', height: 'clamp(200px, 18.5vw, 224px)' },
  { cls: 'mosaic-d', height: 'clamp(196px, 17vw, 208px)' },
  { cls: 'mosaic-d', height: 'clamp(196px, 17vw, 208px)' },
];

const VIBE_COLORS: Record<string, { bg: string; fg: string }> = {
  balanced: { bg: '#2F5BFF', fg: '#FFFFFF' },
  vibrant: { bg: '#FF8A6E', fg: '#101014' },
  pastel: { bg: '#FFC9D8', fg: '#101014' },
  earthy: { bg: '#F2D8A7', fg: '#3D2A12' },
  cool: { bg: '#0E7C86', fg: '#FFFFFF' },
  moody: { bg: '#101014', fg: '#FFFFFF' },
};

export function HomePage() {
  usePageTitle('Perisan Colors — Find your next favorite color');
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [meta, setMeta] = useState<Meta | null>(null);
  const [palettes, setPalettes] = useState<PaletteItem[]>([]);
  const [freshColors, setFreshColors] = useState<ColorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activePalette, setActivePalette] = useState<PaletteItem | null>(null);
  const [likeBusy, setLikeBusy] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.getMeta(controller.signal),
      api.getPalettes({ sort: 'popular', limit: 7, signal: controller.signal }),
      api.getColors({ sort: 'new', limit: 5, signal: controller.signal }),
    ])
      .then(([metaData, paletteData, colorData]) => {
        if (!alive) return;
        setMeta(metaData);
        setPalettes(paletteData.items);
        setFreshColors(colorData.items);
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error).name === 'AbortError') return;
        setError(errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [reloadKey]);

  const updatePaletteEverywhere = useCallback((next: PaletteItem) => {
    setPalettes((list) => list.map((item) => (item.id === next.id ? next : item)));
    setActivePalette((current) => (current && current.id === next.id ? next : current));
  }, []);

  const handleLike = async (palette: PaletteItem) => {
    if (!user) {
      toast('Sign in to love palettes.', 'info');
      navigate(`/auth?mode=signin&next=${encodeURIComponent(`${location.pathname}${location.search}`)}`);
      return;
    }
    setLikeBusy(palette.id);
    try {
      const result = await api.likePalette(palette.id);
      updatePaletteEverywhere({ ...palette, likes: result.likes, likedByMe: result.liked });
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setLikeBusy(null);
    }
  };

  const handleDeleted = (id: number) => {
    setPalettes((list) => list.filter((item) => item.id !== id));
    setActivePalette(null);
  };

  return (
    <>
      <section className="hero">
        <div className="shell">
          <div className="hero-grid">
            <div className="hero-copy rise">
              <p className="hero-kicker">
                <span className="kicker-wheel" aria-hidden="true" />
                A public color library for everyone
              </p>
              <h1 className="hero-title display">
                Find your next
                <span className="hero-title-line">
                  favorite <mark>color.</mark>
                </span>
              </h1>
            </div>
            <div className="hero-side rise delay-1">
              <p className="hero-sub">
                Generate a palette in seconds, or browse colors shared by people who love them.
              </p>
              <div className="hero-cta">
                <Link to="/palettes" className="btn btn-primary btn-lg">
                  Explore palettes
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

          <div className="hero-generator rise delay-2">
            <PaletteGenerator />
          </div>
        </div>
      </section>

      <section className="section home-palettes" aria-labelledby="home-palettes-title">
        <div className="shell">
          <Reveal>
            <div className="section-head">
              <div>
                <h2 id="home-palettes-title" className="section-title display">
                  Palettes worth stealing.
                </h2>
                <p className="section-sub">
                  Most-loved combinations from the community. Take them, remix them, make them yours.
                </p>
              </div>
              <Link to="/palettes" className="text-link section-link">
                Browse all palettes
                <span className="link-chip" aria-hidden="true">
                  <ArrowUpRight size={15} weight="bold" />
                </span>
              </Link>
            </div>
          </Reveal>

          {error ? (
            <div className="state-panel" role="alert">
              <h3>We couldn't load the palette wall.</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="palette-mosaic" aria-label="Loading popular palettes" aria-busy="true">
              {MOSAIC.map((item, index) => (
                <div key={index} className={`${item.cls} palette-skeleton`}>
                  <div className="skeleton skeleton-strip" />
                  <div className="skeleton skeleton-line" />
                  <div className="skeleton skeleton-line skeleton-line-short" />
                </div>
              ))}
            </div>
          ) : (
            <div className="palette-mosaic">
              {palettes.map((palette, index) => {
                const layout = MOSAIC[index] ?? MOSAIC[MOSAIC.length - 1];
                return (
                  <Reveal key={palette.id} className={layout.cls} delay={(index % 3) * 70}>
                    <PaletteCard
                      palette={palette}
                      height={layout.height}
                      featured={index < 2}
                      onOpen={() => setActivePalette(palette)}
                      onLike={() => handleLike(palette)}
                      likeBusy={likeBusy === palette.id}
                    />
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="section home-library" aria-labelledby="home-library-title">
        <div className="shell">
          <Reveal>
            <div className="section-head">
              <div>
                <h2 id="home-library-title" className="section-title display">
                  One library. Everyone's colors.
                </h2>
                <p className="section-sub">
                  Add a shade you love. It joins the public shelf, credited to you and ready for anyone to use.
                </p>
              </div>
            </div>
          </Reveal>

          {error ? null : loading || !meta ? (
            <div className="bento" aria-hidden="true">
              <div className="bento-cell skeleton skeleton-tile bento-ink" />
              <div className="bento-cell skeleton skeleton-tile bento-fresh" />
              <div className="bento-cell skeleton skeleton-tile bento-flow" />
              <div className="bento-cell skeleton skeleton-tile bento-people" />
            </div>
          ) : (
            <div className="bento">
              <Reveal className="bento-cell bento-ink">
                <div className="bento-ink-art" aria-hidden="true">
                  <span className="art-swatch art-swatch-one" />
                  <span className="art-swatch art-swatch-two" />
                  <span className="art-swatch art-swatch-three" />
                  <span className="art-swatch art-swatch-four" />
                </div>
                <div className="bento-ink-copy">
                  <span className="tile-label tile-label-light">Public by default</span>
                  <h3 className="bento-heading display">
                    Your color.
                    <br />
                    Everyone's palette.
                  </h3>
                  <p>
                    Every shade you add goes on the public shelf, signed with your name and free for designers
                    anywhere to pick up.
                  </p>
                  <Link
                    to={user ? '/colors?add=1' : '/auth?mode=signup&next=%2Fcolors%3Fadd%3D1'}
                    className="btn btn-white"
                  >
                    <Plus size={17} weight="bold" aria-hidden="true" />
                    Add a color
                    <span className="btn-chip" aria-hidden="true">
                      <ArrowUpRight size={15} weight="bold" />
                    </span>
                  </Link>
                </div>
                <p className="bento-live">
                  <span className="live-dot" aria-hidden="true" />
                  {meta.stats.colors} public colors · {meta.stats.palettes} palettes · {meta.stats.creators} creators
                </p>
              </Reveal>

              <Reveal className="bento-cell bento-fresh" delay={80}>
                <div className="tile-head">
                  <h3 className="tile-title">Fresh on the shelf</h3>
                  <Link to="/colors" className="tile-link">
                    All {meta.stats.colors} colors
                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </div>
                <ul className="fresh-list">
                  {freshColors.map((color) => (
                    <li key={color.hex}>
                      <Link
                        to={`/colors?color=${color.hex.replace('#', '')}`}
                        className="fresh-row"
                        aria-label={`Open ${color.name}, ${color.hex}`}
                      >
                        <span className="fresh-swatch" style={{ background: color.hex }} aria-hidden="true" />
                        <span className="fresh-text">
                          <strong>{color.name}</strong>
                          <small>{color.hex}</small>
                        </span>
                        <span className="fresh-by">@{color.createdBy.username}</span>
                        <ArrowUpRight className="fresh-arrow" size={16} weight="bold" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal className="bento-cell bento-flow" delay={40}>
                <div className="flow-copy">
                  <span className="tile-label tile-label-flow">Palette generator</span>
                  <h3 className="tile-title tile-title-lg">Five colors. One tap. No blank canvas.</h3>
                  <p>Pick a mood, lock the shades you love, and shuffle the rest.</p>
                </div>
                <div className="flow-chips">
                  {GEN_MODES.map((item) => {
                    const vibe = VIBE_COLORS[item.id];
                    return (
                      <span
                        key={item.id}
                        className="vibe-pill"
                        style={{ background: vibe.bg, color: vibe.fg }}
                      >
                        {item.label}
                      </span>
                    );
                  })}
                </div>
                <Link to="/generator" className="text-link">
                  Open the generator
                  <span className="link-chip" aria-hidden="true">
                    <ArrowUpRight size={15} weight="bold" />
                  </span>
                </Link>
              </Reveal>

              <Reveal className="bento-cell bento-people" delay={120}>
                <div className="people-copy">
                  <span className="tile-label tile-label-people">Profiles</span>
                  <h3 className="tile-title tile-title-lg">A shelf for your color taste.</h3>
                  <p>Every color you add and palette you share gets a home on your public page.</p>
                </div>
                <div className="people-side">
                  <div className="people-grid">
                    {meta.creators.map((creator) => {
                      const [bg, fg] = avatarPalette(creator.username);
                      return (
                        <Link key={creator.username} to={`/u/${creator.username}`} className="person-chip">
                          <span className="avatar avatar-sm" style={{ background: bg, color: fg }} aria-hidden="true">
                            {initials(creator.name)}
                          </span>
                          <span className="person-text">
                            <strong>{creator.name}</strong>
                            <small>@{creator.username}</small>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  <Link
                    to={user ? `/u/${user.username}` : '/auth?mode=signup'}
                    className="text-link"
                  >
                    {user ? 'View your profile' : 'Create your profile'}
                    <span className="link-chip" aria-hidden="true">
                      <ArrowUpRight size={15} weight="bold" />
                    </span>
                  </Link>
                </div>
              </Reveal>
            </div>
          )}
        </div>
      </section>

      <section className="section home-cta">
        <div className="shell">
          <Reveal>
            <div className="cta-band">
              <div className="cta-band-bars" aria-hidden="true">
                <span style={{ background: '#FF8A6E' }} />
                <span style={{ background: '#F6D565' }} />
                <span style={{ background: '#A9E8C5' }} />
                <span style={{ background: '#2F5BFF' }} />
                <span style={{ background: '#FFFFFF' }} />
              </div>
              <div className="cta-band-copy">
                <h2 className="display">Put your colors on the map.</h2>
                <p>Free to join. Everything you share is public, credited to you, and ready for the world to use.</p>
                <div className="cta-band-actions">
                  <Link
                    to={user ? `/u/${user.username}` : '/auth?mode=signup'}
                    className="btn btn-white btn-lg"
                  >
                    {user ? 'View your profile' : 'Create your profile'}
                    <span className="btn-chip" aria-hidden="true">
                      <ArrowUpRight size={16} weight="bold" />
                    </span>
                  </Link>
                  <Link to="/colors?add=1" className="btn btn-outline-light btn-lg">
                    Add a color
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {activePalette && (
        <PaletteDetailDialog
          palette={activePalette}
          onClose={() => setActivePalette(null)}
          onChanged={updatePaletteEverywhere}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}
