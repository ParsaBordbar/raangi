import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Plus } from '@phosphor-icons/react';
import type { ColorItem, Meta } from '../types';
import { api, ApiError } from '../lib/api';
import { errorMessage } from '../lib/color';
import { useDebouncedQuery, usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FilterControls } from '../components/FilterControls';
import { tabIdFor } from '../lib/tabs';
import { useEntranceMotion } from '../lib/motion';
import { ColorCard } from '../components/ColorCard';
import { ColorDetailDialog } from '../components/ColorDetailDialog';
import { AddColorDialog } from '../components/AddColorDialog';

const PAGE_SIZE = 16;

export function ColorsPage() {
  usePageTitle('Colors — Raangi');
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const qParam = (searchParams.get('q') ?? '').trim();
  const tagParam = (searchParams.get('tag') ?? '').trim().toLowerCase();
  const sort: 'popular' | 'new' = searchParams.get('sort') === 'new' ? 'new' : 'popular';
  const rawHex = (searchParams.get('color') ?? '').replace(/^#/, '').toUpperCase();
  const requestedHex = /^[0-9A-F]{6}$/.test(rawHex) ? rawHex : null;
  const addRequested = searchParams.get('add') === '1';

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
  const [items, setItems] = useState<ColorItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeColor, setActiveColor] = useState<ColorItem | null>(null);
  const locallyOpened = useRef<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [likeBusy, setLikeBusy] = useState<string | null>(null);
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
  }, [reloadKey]);

  // /colors?add=1 opens the form for signed-in folks and sends everyone else through sign-in first.
  useEffect(() => {
    if (authLoading || !addRequested) return;
    if (user) {
      setAddOpen(true);
      updateParams({ add: null });
    } else {
      const next = `${location.pathname}${location.search}`;
      navigate(`/auth?mode=signin&next=${encodeURIComponent(next)}`, { replace: true });
    }
  }, [addRequested, authLoading, location.pathname, location.search, navigate, updateParams, user]);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    setLoading(true);
    setError('');
    api
      .getColors({ q: qParam, tag: tagParam, sort, limit: PAGE_SIZE, offset: 0, signal: controller.signal })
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

  // Deep links like /colors?color=F45B3F open the color dialog directly.
  useEffect(() => {
    if (!requestedHex) {
      // A card click sets local state before the URL catches up; keep the dialog mounted in between.
      if (locallyOpened.current !== null && activeColor?.hex.replace('#', '') === locallyOpened.current) return;
      locallyOpened.current = null;
      setActiveColor(null);
      return;
    }
    if (activeColor?.hex.replace('#', '') === requestedHex) {
      locallyOpened.current = null;
      return;
    }
    const controller = new AbortController();
    let alive = true;
    api
      .getColor(requestedHex, controller.signal)
      .then(({ color }) => {
        if (alive) setActiveColor(color);
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error).name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 404) {
          toast('That color is not in the public library.', 'info');
          updateParams({ color: null });
        }
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [activeColor?.hex, requestedHex, toast, updateParams]);

  const updateColorEverywhere = useCallback((next: ColorItem) => {
    setItems((list) => list.map((item) => (item.hex === next.hex ? next : item)));
    setActiveColor((current) => (current && current.hex === next.hex ? next : current));
  }, []);

  const openColor = (color: ColorItem) => {
    locallyOpened.current = color.hex.replace('#', '');
    setActiveColor(color);
    updateParams({ color: color.hex.replace('#', '') });
  };

  const closeColor = () => {
    locallyOpened.current = null;
    setActiveColor(null);
    updateParams({ color: null });
  };

  const handleLike = async (color: ColorItem) => {
    if (!user) {
      toast('Sign in to love colors.', 'info');
      const next = `${location.pathname}${location.search}`;
      navigate(`/auth?mode=signin&next=${encodeURIComponent(next)}`);
      return;
    }
    setLikeBusy(color.hex);
    try {
      const result = await api.likeColor(color.hex);
      updateColorEverywhere({ ...color, likes: result.likes, likedByMe: result.liked });
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setLikeBusy(null);
    }
  };

  const handleDeleted = (hex: string) => {
    setItems((list) => list.filter((item) => item.hex !== hex));
    setTotal((count) => Math.max(0, count - 1));
    setActiveColor(null);
    updateParams({ color: null });
    setReloadKey((key) => key + 1);
  };

  const handleCreated = (color: ColorItem) => {
    setAddOpen(false);
    setActiveColor(color);
    updateParams({ color: color.hex.replace('#', ''), add: null });
    setReloadKey((key) => key + 1);
  };

  const handleRequestAdd = () => {
    if (user) {
      setAddOpen(true);
      return;
    }
    toast('Create a free account to add colors to the public library.', 'info');
    navigate(`/auth?mode=signup&next=${encodeURIComponent('/colors?add=1')}`);
  };

  const clearFilters = () => {
    applySearch('');
    updateParams({ tag: null, sort: null });
  };

  const handleLoadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await api.getColors({
        q: qParam,
        tag: tagParam,
        sort,
        limit: PAGE_SIZE,
        offset: items.length,
      });
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.hex));
        return [...prev, ...data.items.filter((item) => !seen.has(item.hex))];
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
    ? 'Loading colors…'
    : `${total} ${total === 1 ? 'color' : 'colors'}${tagParam ? ` tagged #${tagParam}` : ''}${
        qParam ? ` for “${qParam}”` : ''
      }`;

  return (
    <div className="library-page">
      <section className="page-head">
        <div className="shell">
          <div className="page-head-split rise">
            <h1 className="page-title display">
              The people's color
              <br />
              <span className="title-accent">library.</span>
            </h1>
            <div className="page-lead-wrap">
              <p className="page-lead">
                Every shade here was added by someone and is free for anyone to use. Add one of your own and
                it goes public instantly.
              </p>
              <div className="page-head-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleRequestAdd}>
                  <Plus size={18} weight="bold" aria-hidden="true" />
                  Add a color
                  <span className="btn-chip" aria-hidden="true">
                    <ArrowUpRight size={15} weight="bold" />
                  </span>
                </button>
                {meta && (
                  <span className="page-head-note">
                    {meta.stats.colors} colors from {meta.stats.creators} collectors
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="library-section" aria-label="Color results">
        <div className="shell">
          <div className="rise delay-1">
            <FilterControls
              query={query}
              onQueryChange={setQuery}
              onSearchSubmit={applySearch}
              placeholder="Search “terracotta” or F45B3F…"
              searchLabel="Search colors"
              sort={sort}
              onSortChange={(next) => updateParams({ sort: next === 'popular' ? null : next })}
              tags={meta?.colorTags ?? []}
              activeTag={tagParam}
              onTagToggle={(tag) => updateParams({ tag: tag && tag !== tagParam ? tag : null })}
              panelId="colors-results"
            />
          </div>

          <div
            id="colors-results"
            role={meta?.colorTags?.length ? 'tabpanel' : undefined}
            aria-labelledby={meta?.colorTags?.length ? tabIdFor('colors-results', tagParam) : undefined}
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
                <h2>We couldn't load the color shelf.</h2>
                <p>{error}</p>
                <button type="button" className="btn btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
                  Try again
                </button>
              </div>
            ) : loading && items.length === 0 ? (
              <div className="color-grid" aria-busy="true" aria-label="Loading colors">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="color-card-skeleton">
                    <div className="skeleton skeleton-swatch" />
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
                <h2>No colors match that search.</h2>
                <p>Try a different shade, hex code or topic. Or add the color you were looking for.</p>
                {hasFilters ? (
                  <button type="button" className="btn btn-primary" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={handleRequestAdd}>
                    Add a color
                    <span className="btn-chip" aria-hidden="true">
                      <ArrowUpRight size={15} weight="bold" />
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  ref={gridRef}
                  className={`color-grid${refetching ? ' is-refetching' : ''}`}
                  aria-busy={loading}
                >
                  {items.map((color) => (
                    <ColorCard
                      key={color.hex}
                      color={color}
                      onOpen={() => openColor(color)}
                      onLike={() => handleLike(color)}
                      likeBusy={likeBusy === color.hex}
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
                      {loadingMore ? 'Loading…' : 'Show more colors'}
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

      {activeColor && (
        <ColorDetailDialog
          color={activeColor}
          onClose={closeColor}
          onChanged={updateColorEverywhere}
          onDeleted={handleDeleted}
        />
      )}

      {addOpen && (
        <AddColorDialog
          onClose={() => setAddOpen(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
