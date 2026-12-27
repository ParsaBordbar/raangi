import { useCallback, useEffect, useRef, useState } from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import type { TagSummary } from '../types';

interface FilterControlsProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  placeholder: string;
  searchLabel: string;
  sort: 'popular' | 'new';
  onSortChange: (sort: 'popular' | 'new') => void;
  tags: TagSummary[];
  activeTag: string;
  onTagToggle: (tag: string) => void;
  sortLabels?: { popular: string; new: string };
}

export function FilterControls({
  query,
  onQueryChange,
  onSearchSubmit,
  placeholder,
  searchLabel,
  sort,
  onSortChange,
  tags,
  activeTag,
  onTagToggle,
  sortLabels = { popular: 'Most loved', new: 'Newest' },
}: FilterControlsProps) {
  const tagRowRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ left: false, right: false });

  const updateFade = useCallback(() => {
    const row = tagRowRef.current;
    if (!row) return;
    const maxScroll = row.scrollWidth - row.clientWidth;
    const left = row.scrollLeft > 4;
    const right = maxScroll > 4 && row.scrollLeft < maxScroll - 4;
    setFade((current) =>
      current.left === left && current.right === right ? current : { left, right }
    );
  }, []);

  // On phones the tag strip scrolls horizontally; keep the chosen chip in view
  // and show edge fades only while more chips are available off-screen.
  useEffect(() => {
    const row = tagRowRef.current;
    if (!row) return;
    updateFade();
    const observer = new ResizeObserver(updateFade);
    observer.observe(row);
    return () => observer.disconnect();
  }, [tags, updateFade]);

  useEffect(() => {
    const row = tagRowRef.current;
    if (!row || !activeTag) return;
    const active = row.querySelector<HTMLElement>('.filter-chip.is-active');
    if (!active) return;
    const left = active.offsetLeft;
    const right = left + active.offsetWidth;
    if (left < row.scrollLeft) {
      row.scrollTo({ left: Math.max(0, left - 12), behavior: 'smooth' });
    } else if (right > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: right - row.clientWidth + 12, behavior: 'smooth' });
    }
  }, [activeTag, tags]);

  return (
    <div className="library-controls">
      <div className="library-controls-top">
        <form
          className="search-box"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            onSearchSubmit(query);
          }}
        >
          <MagnifyingGlass size={19} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={placeholder}
            aria-label={searchLabel}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                onQueryChange('');
                onSearchSubmit('');
              }}
            >
              <X size={15} weight="bold" aria-hidden="true" />
            </button>
          )}
        </form>

        <div className="sort-control" role="group" aria-label="Sort results">
          <button
            type="button"
            className={`sort-btn${sort === 'popular' ? ' is-active' : ''}`}
            aria-pressed={sort === 'popular'}
            onClick={() => onSortChange('popular')}
          >
            {sortLabels.popular}
          </button>
          <button
            type="button"
            className={`sort-btn${sort === 'new' ? ' is-active' : ''}`}
            aria-pressed={sort === 'new'}
            onClick={() => onSortChange('new')}
          >
            {sortLabels.new}
          </button>
        </div>
      </div>

      {tags.length > 0 && (
        <div
          className={`tag-filter-wrap${fade.left ? ' has-fade-left' : ''}${fade.right ? ' has-fade-right' : ''}`}
        >
          <div
            ref={tagRowRef}
            className="tag-filter"
            role="group"
            aria-label="Filter by topic"
            onScroll={updateFade}
          >
            <button
              type="button"
              className={`filter-chip${!activeTag ? ' is-active' : ''}`}
              aria-pressed={!activeTag}
              onClick={() => onTagToggle('')}
            >
              All topics
            </button>
            {tags.map((tag) => (
              <button
                key={tag.tag}
                type="button"
                className={`filter-chip${activeTag === tag.tag ? ' is-active' : ''}`}
                aria-pressed={activeTag === tag.tag}
                onClick={() => onTagToggle(tag.tag)}
              >
                #{tag.tag}
                <span className="filter-count">{tag.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
