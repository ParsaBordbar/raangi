import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/**
 * Keeps local input responsive while syncing a debounced value into the URL.
 * Tracks the last committed value so URL updates caused by our own debounce
 * never overwrite newer keystrokes or an immediate submit/clear.
 */
export function useDebouncedQuery(
  urlQuery: string,
  commit: (value: string) => void,
  delay = 320
): {
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  submit: (value: string) => void;
} {
  const [query, setQuery] = useState(urlQuery);
  const lastCommitted = useRef(urlQuery);

  useEffect(() => {
    if (urlQuery === lastCommitted.current) return;
    lastCommitted.current = urlQuery;
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === lastCommitted.current) return;
    const timer = window.setTimeout(() => {
      lastCommitted.current = trimmed;
      commit(trimmed);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [query, commit, delay]);

  const submit = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      lastCommitted.current = trimmed;
      setQuery(value);
      commit(trimmed);
    },
    [commit]
  );

  return { query, setQuery, submit };
}
