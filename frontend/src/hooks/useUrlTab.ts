import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Page-level tab state kept in the URL (`?tab=<id>`), so tabs survive refresh,
 * back/forward and can be linked. The first value is the default and is omitted from the URL.
 * Unknown `?tab=` values fall back to the default.
 */
export function useUrlTab<T extends string>(
  values: readonly [T, ...T[]],
  key = 'tab',
): [T, (next: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(key);
  const active = values.find((v) => v === raw) ?? values[0];

  const setTab = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === values[0]) params.delete(key);
          else params.set(key, next);
          return params;
        },
        // A new history entry per tab, so Back/Forward walk through the tabs visited.
      );
    },
    [key, setSearchParams, values],
  );

  return [active, setTab];
}
