import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { tabIdFor } from '../lib/tabs';

export interface ScrollableTabItem {
  id: string;
  label: string;
  count?: number;
}

interface ScrollableTabsProps {
  label: string;
  tabs: ScrollableTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  panelId: string;
}

const EDGE_SPACE = 40;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isRtl(element: HTMLElement) {
  return getComputedStyle(element).direction === 'rtl';
}

/**
 * Horizontal scrollable tab strip: native scrolling, scroll-aware edge fades,
 * pointer-capable chevron controls, and WAI-ARIA tab keyboard navigation.
 */
export function ScrollableTabs({
  label,
  tabs,
  activeId,
  onSelect,
  panelId,
}: ScrollableTabsProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ overflow: false, canStart: false, canEnd: false });

  const measure = useCallback(() => {
    const row = viewportRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;
    const overflow = max > 2;
    const position = isRtl(row) ? -row.scrollLeft : row.scrollLeft;
    const canStart = overflow && position > 2;
    const canEnd = overflow && position < max - 2;
    setScroll((current) =>
      current.overflow === overflow && current.canStart === canStart && current.canEnd === canEnd
        ? current
        : { overflow, canStart, canEnd }
    );
  }, []);

  useEffect(() => {
    const row = viewportRef.current;
    if (!row) return;
    measure();
    row.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => {
      row.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [measure, tabs]);

  // Keep the focused or selected tab out of the faded/chevron edges without moving the page.
  const ensureVisible = useCallback((element: HTMLElement | null) => {
    const row = viewportRef.current;
    if (!row || !element) return;
    const rtl = isRtl(row);
    const rowRect = row.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const beforeStart = rtl ? rowRect.right - rect.right : rect.left - rowRect.left;
    const afterEnd = rtl ? rowRect.left - rect.left : rect.right - rowRect.right;
    let delta = 0;
    if (beforeStart < EDGE_SPACE) {
      delta = (beforeStart - EDGE_SPACE) * (rtl ? -1 : 1);
    } else if (afterEnd > -EDGE_SPACE) {
      delta = (afterEnd + EDGE_SPACE) * (rtl ? -1 : 1);
    }
    if (Math.abs(delta) < 1) return;
    row.scrollBy({ left: delta, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  useEffect(() => {
    const row = viewportRef.current;
    ensureVisible(row?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? null);
  }, [activeId, ensureVisible, tabs]);

  const scrollByPage = (direction: -1 | 1) => {
    const row = viewportRef.current;
    if (!row) return;
    const distance = Math.max(120, row.clientWidth * 0.7);
    row.scrollBy({
      left: direction * distance * (isRtl(row) ? -1 : 1),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = viewportRef.current;
    const rtl = row ? isRtl(row) : false;
    let next = index;
    if (event.key === 'ArrowRight') next = index + (rtl ? -1 : 1);
    else if (event.key === 'ArrowLeft') next = index + (rtl ? 1 : -1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;

    event.preventDefault();
    next = (next + tabs.length) % tabs.length;
    const item = tabs[next];
    onSelect(item.id);
    row?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    ensureVisible(event.currentTarget);
  };

  const fadeStyle = {
    '--fade-start': scroll.canStart ? '2rem' : '0px',
    '--fade-end': scroll.canEnd ? '2rem' : '0px',
  } as CSSProperties;

  return (
    <div className={`tag-filter-wrap${scroll.overflow ? ' is-scrollable' : ''}`}>
      <button
        type="button"
        className="tabs-chevron tabs-chevron-start"
        aria-label="Scroll topics backward"
        disabled={!scroll.canStart}
        onClick={() => scrollByPage(-1)}
      >
        <CaretLeft size={18} weight="bold" aria-hidden="true" />
      </button>
      <div
        ref={viewportRef}
        className="tag-filter tabs-viewport"
        style={fadeStyle}
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              id={tabIdFor(panelId, tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              className={`filter-chip${selected ? ' is-active' : ''}`}
              onClick={() => onSelect(tab.id)}
              onFocus={handleFocus}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="filter-count" aria-hidden="true">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="tabs-chevron tabs-chevron-end"
        aria-label="Scroll topics forward"
        disabled={!scroll.canEnd}
        onClick={() => scrollByPage(1)}
      >
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
