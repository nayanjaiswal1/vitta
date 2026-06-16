/**
 * QueryBoundary
 *
 * Single, declarative wrapper that consolidates the loading / error / empty /
 * success branching that was previously hand-rolled in every page. It is built
 * on the existing design-system primitives (LoadingSpinner, Skeleton,
 * ErrorState, EmptyState) and the shared ErrorBoundary.
 *
 * It deliberately distinguishes two loading modes so the UI stays responsive:
 *
 *  1. Initial load  — there is no data yet. We render a full skeleton/spinner
 *     scoped to this boundary (never a full-page blocker).
 *  2. Background refetch — data already exists but is being revalidated. We keep
 *     the existing data on screen and overlay a subtle, non-blocking "updating"
 *     indicator instead of throwing the user back to a skeleton.
 *
 * @example
 * ```tsx
 * const { data, isLoading, isFetching, isError, refetch } = useHouseholds();
 *
 * <QueryBoundary
 *   isLoading={isLoading}
 *   isFetching={isFetching}
 *   isError={isError}
 *   data={data}
 *   onRetry={refetch}
 *   loadingVariant="skeleton"
 *   empty={{ icon: Home, title: 'No households yet', action: { label: 'Create', onClick: open } }}
 * >
 *   {(households) => <HouseholdGrid households={households} />}
 * </QueryBoundary>
 * ```
 */
import { ReactNode } from 'react';
import { Loader2, LucideIcon } from 'lucide-react';
import { LoadingSpinner, LoadingSkeleton } from '@/components/ui/LoadingSpinner';
import { ErrorState, EmptyState } from '@/components/ui/EmptyState';
import { ErrorBoundary } from '@/components/error-boundary';
import { cn } from '@/lib/utils';

interface EmptyConfig {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}

interface QueryBoundaryProps<T> {
  /** Initial load flag (react-query `isLoading`/`isPending`). */
  isLoading?: boolean;
  /** Background revalidation flag (react-query `isFetching`). */
  isFetching?: boolean;
  /** Error flag. Defaults to `!!error` when omitted. */
  isError?: boolean;
  /** The error itself (used only to derive `isError` when not supplied). */
  error?: unknown;
  /** The resolved data. */
  data: T | undefined;
  /** Retry handler, wired into the error state's "Try Again" button. */
  onRetry?: () => void;

  /**
   * Predicate that decides whether `data` should be treated as empty.
   * Defaults to: nullish, or an array with `length === 0`.
   */
  isEmpty?: (data: NonNullable<T>) => boolean;

  /** Initial-load visual. `spinner` (default) or `skeleton` rows. */
  loadingVariant?: 'spinner' | 'skeleton';
  /** Custom initial-load node, overrides `loadingVariant`. */
  loadingFallback?: ReactNode;
  loadingMessage?: string;
  /** Number of rows for the skeleton variant. */
  skeletonRows?: number;

  /** Error state copy. */
  errorTitle?: string;
  errorDescription?: string;

  /** Empty state config, or a fully custom node. */
  empty?: EmptyConfig | ReactNode;

  /**
   * Show the subtle overlay indicator during background refetches.
   * Defaults to true. The indicator is scoped to this boundary only.
   */
  showRefetchIndicator?: boolean;

  /** Error-boundary granularity for render errors in children. */
  errorBoundaryLevel?: 'page' | 'component';

  className?: string;
  /** Render-prop (receives non-null data) or plain node. */
  children: ((data: NonNullable<T>) => ReactNode) | ReactNode;
}

function defaultIsEmpty<T>(data: NonNullable<T>): boolean {
  if (Array.isArray(data)) return data.length === 0;
  return false;
}

function isEmptyConfig(value: unknown): value is EmptyConfig {
  return (
    typeof value === 'object' &&
    value !== null &&
    !('$$typeof' in (value as Record<string, unknown>))
  );
}

/** Subtle, non-blocking "updating" pill shown during background refetches. */
function RefetchIndicator() {
  return (
    <div
      className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-border bg-background/90 px-2.5 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-3 w-3 animate-spin" />
      <span>Updating…</span>
    </div>
  );
}

export function QueryBoundary<T>({
  isLoading,
  isFetching,
  isError,
  error,
  data,
  onRetry,
  isEmpty = defaultIsEmpty,
  loadingVariant = 'spinner',
  loadingFallback,
  loadingMessage,
  skeletonRows = 5,
  errorTitle,
  errorDescription,
  empty,
  showRefetchIndicator = true,
  errorBoundaryLevel = 'component',
  className,
  children,
}: QueryBoundaryProps<T>) {
  const hasData = data !== undefined && data !== null;
  const errored = isError ?? !!error;

  // 1. Hard error with no data to fall back on → blocking error state.
  if (errored && !hasData) {
    return (
      <ErrorState
        title={errorTitle}
        description={errorDescription}
        retry={onRetry}
        className={className}
      />
    );
  }

  // 2. Initial load (no data yet) → scoped skeleton/spinner.
  if (isLoading && !hasData) {
    if (loadingFallback) return <>{loadingFallback}</>;
    if (loadingVariant === 'skeleton') {
      return <LoadingSkeleton rows={skeletonRows} />;
    }
    return <LoadingSpinner centered message={loadingMessage} className={className} />;
  }

  // 3. Loaded but empty (no data, or data the caller considers empty) → empty
  //    state. Skipped while the first payload is still loading.
  const treatAsEmpty = !hasData || isEmpty(data as NonNullable<T>);
  if (treatAsEmpty && !isLoading) {
    if (empty && !isEmptyConfig(empty)) return <>{empty}</>;
    const cfg = (empty as EmptyConfig | undefined) ?? {};
    return (
      <EmptyState
        icon={cfg.icon}
        title={cfg.title ?? 'No data found'}
        description={cfg.description}
        action={cfg.action}
        secondaryAction={cfg.secondaryAction}
        className={className}
      />
    );
  }

  // 4. Success — render children, keeping data on screen during background
  //    refetches and overlaying the non-blocking "updating" indicator.
  const content =
    typeof children === 'function'
      ? hasData
        ? (children as (d: NonNullable<T>) => ReactNode)(data as NonNullable<T>)
        : null
      : children;

  const showIndicator = showRefetchIndicator && isFetching && hasData;

  return (
    <ErrorBoundary level={errorBoundaryLevel}>
      {showIndicator ? (
        <div className={cn('relative', className)}>
          <RefetchIndicator />
          {content}
        </div>
      ) : (
        content
      )}
    </ErrorBoundary>
  );
}

export default QueryBoundary;
