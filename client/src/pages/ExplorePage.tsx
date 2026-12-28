import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ArrowsClockwise } from '@phosphor-icons/react';
import type { Meta, PaletteItem } from '../types';
import { api, ApiError } from '../lib/api';
import { errorMessage } from '../lib/color';
import { useDebouncedQuery, usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FilterControls } from '../components/FilterControls';
import { tabIdFor } from '../lib/tabs';
import { useEntranceMotion } from '../lib/motion';
import { PaletteCard } from '../components/PaletteCard';
import { PaletteDetailDialog } from '../components/PaletteDetailDialog';

const PAGE_SIZE = 12;

export function ExplorePage() {
  usePageTitle('Explore Palettes — Raangi');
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

  const commitQuery = useCallback(
    (value: string) => updateParams({ q: value || null }),
    [updateParams]
  );
  const { query, setQuery, submit: applySearch } = useDebouncedQuery(qParam, commitQuery);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [items, setItems] = useState<PaletteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activePalette, setActivePalette] = useState<PaletteItem | null>(null);
  const locallyOpened = useRef<number | null>(null);
  const [likeBusy, setLikeBusy] = useState<number | null>(null);
  const gridRef = useEntranceMotion<HTMLDivElement>(':scope > *', loading);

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
      // A card click sets local state before the URL catches up; keep the dialog mounted in between.
      if (locallyOpened.current !== null && activePalette?.id === locallyOpened.current) return;
      locallyOpened.current = null;
      setActivePalette(null);
      return;
    }
    if (activePalette?.id === requestedPaletteId) {
      locallyOpened.current = null;
      return;
    }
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
    locallyOpened.current = palette.id;
    setActivePalette(palette);
    updateParams({ palette: String(palette.id) });
  };

  const closePalette = () => {
    locallyOpened.current = null;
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

  const clearFilters = () => {
    applySearch('');
    updateParams({ tag: null, sort: null });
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
  const refetching = loading && items.length > 0 && !error;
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
              panelId="palettes-results"
            />
          </div>

          <div
            id="palettes-results"
            role={meta?.paletteTags?.length ? 'tabpanel' : undefined}
            aria-labelledby={meta?.paletteTags?.length ? tabIdFor('palettes-results', tagParam) : undefined}
          >
              <div className={`results-bar${refetching ? ' is-refetching' : ''}`}>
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
            ) : loading && items.length === 0 ? (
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
                <div
                  ref={gridRef}
                  className={`palette-grid${refetching ? ' is-refetching' : ''}`}
                  aria-busy={loading}
                >
                  {items.map((palette) => (
                    <PaletteCard
                      key={palette.id}
                      palette={palette}
                      height="clamp(188px, 18vw, 224px)"
                      onOpen={() => openPalette(palette)}
                      onLike={() => handleLike(palette)}
                      likeBusy={likeBusy === palette.id}
                      selected={activePalette?.id === palette.id}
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
