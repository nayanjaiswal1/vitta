import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getCacheConfig } from '@config/queryClient';

/**
 * Options for usePrefetchQuery hook
 */
export interface UsePrefetchOptions<T> {
  /** Query key - can be a string or array */
  queryKey: string | readonly unknown[];
  /** Query function to fetch data */
  queryFn: () => Promise<T>;
  /** Time in ms before data is considered stale (defaults to cache config) */
  staleTime?: number;
  /** Only prefetch if data is older than this (in ms) */
  olderThan?: number;
}

/**
 * usePrefetchQuery - Hook for prefetching data based on user interactions
 *
 * Common use cases:
 * - Prefetch on hover (mouse enter)
 * - Prefetch on mount for likely-needed data
 * - Prefetch when user is idle
 *
 * @example
 * ```ts
 * const prefetchTransaction = usePrefetchQuery({
 *   queryKey: ['transactions', 'detail', id],
 *   queryFn: () => transactionsApi.getById(id),
 * });
 *
 * // Use in component
 * <Link onMouseEnter={() => prefetchTransaction(id)} to={`/transactions/${id}`} />
 * ```
 */
export function usePrefetchQuery<T>({
  queryKey,
  queryFn,
  staleTime,
  olderThan,
}: UsePrefetchOptions<T>) {
  const queryClient = useQueryClient();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prefetch = useCallback(async () => {
    // Normalize query key to array
    const keyArray = Array.isArray(queryKey) ? queryKey : [queryKey];

    // Check if we should skip prefetch
    if (olderThan) {
      const cached = queryClient.getQueryData(keyArray);
      if (cached) {
        const dataState = queryClient.getQueryState(keyArray);
        const dataAge = dataState?.dataUpdatedAt ? Date.now() - dataState.dataUpdatedAt : Infinity;
        if (dataAge < olderThan) {
          return; // Data is still fresh enough
        }
      }
    }

    // Get stale time from cache config or use provided value
    const baseKey: string = Array.isArray(queryKey) ? String(queryKey[0]) : String(queryKey);
    const cacheConfig = getCacheConfig(baseKey);
    const effectiveStaleTime = staleTime ?? cacheConfig.staleTime;

    try {
      await queryClient.prefetchQuery({
        queryKey: keyArray,
        queryFn,
        staleTime: effectiveStaleTime,
      });
    } catch (error) {
      // Silently fail - prefetch errors shouldn't disrupt user experience
      console.debug('Prefetch failed:', error);
    }
  }, [queryClient, queryKey, queryFn, staleTime, olderThan]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    /** Execute prefetch immediately */
    prefetch,
    /** Prefetch with debounce - useful for hover events */
    prefetchDebounced: (delay = 150) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(prefetch, delay);
    },
    /** Cancel any pending debounced prefetch */
    cancelPrefetch: () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    },
  };
}

/**
 * Options for usePrefetchOnHover hook
 */
export interface UsePrefetchOnHoverOptions<T> extends Omit<UsePrefetchOptions<T>, 'olderThan'> {
  /** Delay in ms before prefetching (default: 200ms) */
  delay?: number;
}

/**
 * usePrefetchOnHover - Hook specifically optimized for hover prefetching
 *
 * Automatically handles debouncing and cancellation on mouse leave
 *
 * @example
 * ```ts
 * const { prefetch, onMouseEnter, onMouseLeave } = usePrefetchOnHover({
 *   queryKey: ['transactions', 'detail', id],
 *   queryFn: () => transactionsApi.getById(id),
 *   delay: 200, // ms to wait before prefetching
 * });
 *
 * <Link
 *   onMouseEnter={onMouseEnter}
 *   onMouseLeave={onMouseLeave}
 *   to={`/transactions/${id}`}
 * >
 * ```
 */
export function usePrefetchOnHover<T>({
  queryKey,
  queryFn,
  delay = 200,
  staleTime,
}: UsePrefetchOnHoverOptions<T>) {
  const queryClient = useQueryClient();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doPrefetch = useCallback(async () => {
    const keyArray = Array.isArray(queryKey) ? queryKey : [queryKey];
    const baseKey: string = Array.isArray(queryKey) ? String(queryKey[0]) : String(queryKey);
    const cacheConfig = getCacheConfig(baseKey);
    const effectiveStaleTime = staleTime ?? cacheConfig.staleTime;

    try {
      await queryClient.prefetchQuery({
        queryKey: keyArray,
        queryFn,
        staleTime: effectiveStaleTime,
      });
    } catch (error) {
      console.debug('Hover prefetch failed:', error);
    }
  }, [queryClient, queryKey, queryFn, staleTime]);

  const onMouseEnter = useCallback(() => {
    // Cancel any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    // Start new debounce timer
    timeoutRef.current = setTimeout(doPrefetch, delay);
  }, [doPrefetch, delay]);

  const onMouseLeave = useCallback(() => {
    // Cancel prefetch if mouse leaves before delay
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    /** Execute prefetch immediately */
    prefetch: doPrefetch,
    /** Event handler for mouse enter - starts debounced prefetch */
    onMouseEnter,
    /** Event handler for mouse leave - cancels pending prefetch */
    onMouseLeave,
    /** Combined handlers for convenience */
    handlers: {
      onMouseEnter,
      onMouseLeave,
    },
  };
}

/**
 * usePrefetchOnMount - Hook for prefetching data when component mounts
 *
 * Useful for prefetching data that will likely be needed soon
 *
 * @example
 * ```ts
 * usePrefetchOnMount({
 *   queryKey: ['categories'],
 *   queryFn: () => categoriesApi.getAll(),
 * });
 * ```
 */
export function usePrefetchOnMount<T>({ queryKey, queryFn, staleTime }: UsePrefetchOptions<T>) {
  const queryClient = useQueryClient();
  const hasPrefetched = useRef(false);

  useEffect(() => {
    // Only prefetch once per component instance
    if (hasPrefetched.current) {
      return;
    }

    const keyArray = Array.isArray(queryKey) ? queryKey : [queryKey];
    const baseKey: string = Array.isArray(queryKey) ? String(queryKey[0]) : String(queryKey);
    const cacheConfig = getCacheConfig(baseKey);
    const effectiveStaleTime = staleTime ?? cacheConfig.staleTime;

    // Check if data already exists and is fresh
    const existingData = queryClient.getQueryData(keyArray);
    if (existingData) {
      return; // Already have data
    }

    hasPrefetched.current = true;

    queryClient
      .prefetchQuery({
        queryKey: keyArray,
        queryFn,
        staleTime: effectiveStaleTime,
      })
      .catch((error) => {
        console.debug('Mount prefetch failed:', error);
      });
  }, [queryClient, queryKey, queryFn, staleTime]);
}
