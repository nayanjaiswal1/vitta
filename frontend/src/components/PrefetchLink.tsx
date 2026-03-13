import React, { useCallback, useRef } from 'react';
import { Link as RouterLink, LinkProps as RouterLinkProps } from 'react-router-dom';
import { usePrefetchOnHover } from '@/hooks/usePrefetchQuery';

type PrefetchVariant = 'none' | 'hover' | 'mount';

/**
 * Props for PrefetchLink component
 */
export interface PrefetchLinkProps extends Omit<
  RouterLinkProps,
  'onClick' | 'onMouseEnter' | 'onMouseLeave'
> {
  /** What data to prefetch on hover */
  prefetch?: PrefetchVariant;
  /** Query function to prefetch */
  prefetchQueryFn?: () => Promise<unknown>;
  /** Query key for prefetch (used with prefetchQueryFn) */
  prefetchQueryKey?: string | readonly unknown[];
  /** Debounce delay for hover prefetch (default: 200ms) */
  prefetchDelay?: number;
  /** Custom click handler - receives the original onClick */
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Link component with built-in prefetching
 *
 * A drop-in replacement for React Router's Link component that
 * automatically prefetches data on hover.
 *
 * @example
 * ```tsx
 * // Basic usage - prefetch transaction detail on hover
 * <PrefetchLink
 *   to="/transactions/123"
 *   prefetchQueryKey={['transaction', '123']}
 *   prefetchQueryFn={() => transactionsApi.getById('123')}
 * >
 *   View Transaction
 * </PrefetchLink>
 *
 * // Prefetch on mount instead of hover
 * <PrefetchLink
 *   to="/transactions/123"
 *   prefetch="mount"
 *   prefetchQueryKey={['transaction', '123']}
 *   prefetchQueryFn={() => transactionsApi.getById('123')}
 * >
 *   View Transaction
 * </PrefetchLink>
 * ```
 */
export const PrefetchLink: React.FC<PrefetchLinkProps> = ({
  prefetch = 'hover',
  prefetchQueryFn,
  prefetchQueryKey,
  prefetchDelay = 200,
  onClick,
  children,
  ...linkProps
}) => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    prefetch: doPrefetch,
    onMouseEnter,
    onMouseLeave,
  } = usePrefetchOnHover({
    queryKey: prefetchQueryKey || [''],
    queryFn: prefetchQueryFn || (() => Promise.resolve()),
    delay: prefetchDelay,
  });

  const handleMouseEnter = useCallback(() => {
    if (prefetch === 'hover' && prefetchQueryFn) {
      onMouseEnter();
    }
  }, [prefetch, prefetchQueryFn, onMouseEnter]);

  const handleMouseLeave = useCallback(() => {
    if (prefetch === 'hover' && prefetchQueryFn) {
      onMouseLeave();
    }
  }, [prefetch, prefetchQueryFn, onMouseLeave]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      // Immediately prefetch on click for faster navigation
      if (prefetchQueryFn) {
        // Use setTimeout to not block the click handler
        setTimeout(() => doPrefetch(), 0);
      }
      onClick?.(e);
    },
    [prefetchQueryFn, doPrefetch, onClick],
  );

  // Prefetch on mount if specified
  React.useEffect(() => {
    if (prefetch === 'mount' && prefetchQueryFn) {
      doPrefetch();
    }
  }, [prefetch, prefetchQueryFn, doPrefetch]);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Don't add event handlers if no prefetch function
  const eventHandlers = prefetchQueryFn
    ? {
        onMouseEnter: handleMouseEnter,
        onMouseLeave: handleMouseLeave,
        onClick: handleClick,
      }
    : {};

  return (
    <RouterLink {...linkProps} {...eventHandlers}>
      {children}
    </RouterLink>
  );
};

export default PrefetchLink;
