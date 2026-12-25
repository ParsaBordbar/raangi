import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ArrowsClockwise } from '@phosphor-icons/react';
import type { Meta, PaletteItem } from '../types';
import { api, ApiError } from '../lib/api';
import { errorMessage } from '../lib/color';
import { usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FilterControls } from '../components/FilterControls';
import { PaletteCard } from '../components/PaletteCard';
import { PaletteDetailDialog } from '../components/PaletteDetailDialog';

const PAGE_SIZE = 12;

export function ExplorePage() {
  usePageTitle('Explore Palettes — Perisan Colors');
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const qParam = (searchParams.get('q') ?? '').trim();
  const tagParam = (searchParams.get('tag') ?? '').trim().toLowerCase();
  const sort: 'popular' | 'new' = searchParams.get('sort') === 'new' ? 'new' : 'popular';
  const rawPaletteId = searchParams.get('palette');
  const requestedPaletteId = rawPaletteId && /^\d+$/.test(rawPaletteId) ? Number(rawPaletteId) : null;

  const [query, setQuery] = useState(qParam);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [items, setItems] = useState<PaletteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activePalette, setActivePalette] = useState<PaletteItem | null>(null);
  const [likeBusy, setLikeBusy] = useState<number | null>(null);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === '') next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  // Debounced search-as-you-type; Enter or the clear button applies immediately.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = query.trim();
      if (trimmed === qParam) return;
      updateParams({ q: trimmed || null });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [qParam, query, updateParams]);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    api
      .getMeta(controller.signal)
      .then((data) => {
        if (alive) setMeta(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    setLoading(true);
    setError('');
    api
      .getPalettes({ q: qParam, tag: tagParam, sort, limit: PAGE_SIZE, offset: 0, signal: controller.signal })
      .then((data) => {
        if (!alive) return;
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error).name === 'AbortError') return;
        setItems([]);
        setTotal(0);
        setError(errorMessage(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [qParam, tagParam, sort, reloadKey]);

  // Deep links like /palettes?palette=12 open the palette dialog directly.
  useEffect(() => {
    if (requestedPaletteId === null) {
      setActivePalette(null);
      return;
    }
    if (activePalette?.id === requestedPaletteId) return;
    const controller = new AbortController();
    let alive = true;
    api
      .getPalette(requestedPaletteId, controller.signal)
      .then(({ palette }) => {
        if (alive) setActivePalette(palette);
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error).name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 404) {
          toast('That palette is no longer on the wall.', 'info');
          updateParams({ palette: null });
        }
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [activePalette?.id, requestedPaletteId, toast, updateParams]);

  const updatePaletteEverywhere = useCallback((next: PaletteItem) => {
    setItems((list) => list.map((item) => (item.id === next.id ? next : item)));
    setActivePalette((current) => (current && current.id === next.id ? next : current));
  }, []);

  const openPalette = (palette: PaletteItem) => {
    setActivePalette(palette);
    updateParams({ palette: String(palette.id) });
  };

  const closePalette = () => {
    setActivePalette(null);
    updateParams({ palette: null });
  };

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
    setItems((list) => list.filter((item) => item.id !== id));
    setTotal((count) => Math.max(0, count - 1));
    setActivePalette(null);
    updateParams({ palette: null });
  };

  const applySearch = (value: string) => {
    setQuery(value);
    updateParams({ q: value.trim() || null });
  };

  const clearFilters = () => {
    setQuery('');
    updateParams({ q: null, tag: null, sort: null });
  };

  const handleLoadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await api.getPalettes({
        q: qParam,
        tag: tagParam,
        sort,
        limit: PAGE_SIZE,
        offset: items.length,
      });
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...data.items.filter((item) => !seen.has(item.id))];
      });
      setTotal(data.total);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const hasFilters = Boolean(qParam || tagParam);
  const resultLabel = loading
    ? 'Loading palettes…'
    : `${total} ${total === 1 ? 'palette' : 'palettes'}${
        tagParam ? ` tagged #${tagParam}` : ''
      }${qParam ? ` for “${qParam}”` : ''}`;

  return (
    <div className="library-page">
      <section className="page-head">
        <div className="shell">
          <div className="page-head-split rise">
            <h1 className="page-title display">
              Find a palette for your <span className="title-accent">next idea.</span>
            </h1>
            <div className="page-lead-wrap">
              <p className="page-lead">
                Search by mood, topic or hex code. Every palette is public and free to use — remix it, save
                it, make it yours.
              </p>
              <Link to="/generator" className="text-link">
                Or build one from scratch
                <span className="link-chip" aria-hidden="true">
                  <ArrowUpRight size={15} weight="bold" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="library-section" aria-label="Palette results">
        <div className="shell">
          <div className="rise delay-1">
            <FilterControls
              query={query}
              onQueryChange={setQuery}
              onSearchSubmit={applySearch}
              placeholder="Search “citrus”, “pastel” or F9C80E…"
              searchLabel="Search palettes"
              sort={sort}
              onSortChange={(next) => updateParams({ sort: next === 'popular' ? null : next })}
              tags={meta?.paletteTags ?? []}
              activeTag={tagParam}
              onTagToggle={(tag) => updateParams({ tag: tag && tag !== tagParam ? tag : null })}
            />
          </div>

          <div className="results-bar">
            <p aria-live="polite">{resultLabel}</p>
            {hasFilters && (
              <button type="button" className="text-btn" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          {error ? (
            <div className="state-panel" role="alert">
              <h2>We couldn't load the palette wall.</h2>
              <p>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="palette-grid" aria-busy="true" aria-label="Loading palettes">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="palette-card-skeleton">
                  <div className="skeleton skeleton-strip" />
                  <div className="skeleton skeleton-line" />
                  <div className="skeleton skeleton-line skeleton-line-short" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="state-panel state-empty">
              <div className="empty-swatches" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <h2>No palettes match that search.</h2>
              <p>Try a different mood, hex code or topic. Good color is in here somewhere.</p>
              {hasFilters ? (
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <Link to="/generator" className="btn btn-primary">
                  Make a palette
                  <span className="btn-chip" aria-hidden="true">
                    <ArrowUpRight size={15} weight="bold" />
                  </span>
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="palette-grid">
                {items.map((palette) => (
                  <PaletteCard
                    key={palette.id}
                    palette={palette}
                    height="clamp(188px, 18vw, 224px)"
                    onOpen={() => openPalette(palette)}
                    onLike={() => handleLike(palette)}
                    likeBusy={likeBusy === palette.id}
                  />
                ))}
              </div>
              {items.length < total && (
                <div className="load-more">
                  <button
                    type="button"
                    className="btn btn-ghost btn-lg"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? 'Loading…' : 'Show more palettes'}
                    {!loadingMore && <ArrowsClockwise size={17} aria-hidden="true" />}
                  </button>
                  <span>
                    Showing {items.length} of {total}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {activePalette && (
        <PaletteDetailDialog
          palette={activePalette}
          onClose={closePalette}
          onChanged={updatePaletteEverywhere}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
