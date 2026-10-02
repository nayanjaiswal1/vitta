import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Optimized React Query configuration with:
 * - Per-data-type cache strategies
 * - Smart invalidation
 * - Persistent cache
 * - Query deduplication
 * - Background refresh
 */

/**
 * ⚠️ SECURITY WARNING - XSS Risk ⚠️
 *
 * Query cache is persisted to localStorage WITHOUT encryption.
 * This data is accessible via JavaScript and vulnerable to XSS attacks.
 *
 * RISKS:
 * - Any malicious script injected into the app can read the cached data
 * - Sensitive data (account balances, transactions, personal info) could be exfiltrated
 * - User session tokens if accidentally cached
 *
 * MITIGATIONS:
 * - Never cache sensitive data (use `shouldDehydrateQuery` to filter)
 * - Keep cache TTL short (already configured at max 24 hours)
 * - Implement Content Security Policy (CSP) headers
 * - Use httpOnly cookies for auth (already implemented) instead of localStorage
 * - Consider migrating to sessionStorage for less persistent storage
 *
 * BETTER ALTERNATIVE:
 * - Switch to server-side caching with httpOnly cookie session storage
 * - Use encrypted session storage if client-side caching is required
 */

// Configure cache times based on data volatility
export const CACHE_CONFIG = {
  // Real-time data - shorter cache
  transactions: {
    staleTime: 1000 * 60 * 2, // 2 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
  },
  accounts: {
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 30, // 30 minutes
  },
  // Analytics - medium cache
  dashboard: {
    staleTime: 1000 * 60 * 3, // 3 minutes
    cacheTime: 1000 * 60 * 15, // 15 minutes
  },
  analytics: {
    staleTime: 1000 * 60 * 10, // 10 minutes
    cacheTime: 1000 * 60 * 30, // 30 minutes
  },
  insights: {
    staleTime: 1000 * 60 * 10, // 10 minutes
    cacheTime: 1000 * 60 * 30, // 30 minutes
  },
  // Static-ish data - longer cache
  budgets: {
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 30, // 30 minutes
  },
  categories: {
    staleTime: 1000 * 60 * 15, // 15 minutes
    cacheTime: 1000 * 60 * 60, // 1 hour
  },
  tags: {
    staleTime: 1000 * 60 * 15, // 15 minutes
    cacheTime: 1000 * 60 * 60, // 1 hour
  },
  // User settings - long cache
  settings: {
    staleTime: 1000 * 60 * 30, // 30 minutes
    cacheTime: 1000 * 60 * 120, // 2 hours
  },
} as const;

// Error handler for failed queries
const handleQueryError = (error: Error) => {
  console.error('Query error:', error);
  // Could integrate with error tracking service here
};

// Success handler for mutations
const handleMutationError = (error: Error) => {
  console.error('Mutation error:', error);
  // Could show toast notification here
};

// Query cache with global error handling
const queryCache = new QueryCache({
  onError: handleQueryError,
});

// Mutation cache with global error handling
const mutationCache = new MutationCache({
  onError: handleMutationError,
});

// Create optimized query client
export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      // Default cache configuration
      staleTime: 1000 * 60 * 5, // 5 minutes default
      gcTime: 1000 * 60 * 30, // 30 minutes (formerly cacheTime)

      // Retry configuration
      retry: (failureCount, error: unknown) => {
        // Don't retry on 4xx errors (client errors)
        const err = error as { response?: { status?: number } };
        if (
          err?.response?.status !== undefined &&
          err.response.status >= 400 &&
          err.response.status < 500
        ) {
          return false;
        }
        // Retry up to 2 times for other errors
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Refetch configuration
      refetchOnWindowFocus: false, // Disable aggressive refetching
      refetchOnReconnect: true, // Refetch when coming back online
      refetchOnMount: true, // Refetch on component mount

      // Network mode
      networkMode: 'offlineFirst', // Use cache when offline

      // Query deduplication
      structuralSharing: true, // Prevent unnecessary re-renders
    },
    mutations: {
      // Retry failed mutations
      retry: 1,
      retryDelay: 1000,

      // Network mode
      networkMode: 'offlineFirst',
    },
  },
});

// Configure persistent cache (localStorage)
const localStoragePersister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'fms-query-cache',
  throttleTime: 1000, // Throttle writes to localStorage
});

// Persist query client to localStorage
export const persistOptions = {
  queryClient,
  persister: localStoragePersister,
  maxAge: 1000 * 60 * 60 * 24, // 24 hours
  buster: 'v1', // Increment to invalidate all persisted cache
  dehydrateOptions: {
    // Only persist successful queries
    shouldDehydrateQuery: (query) => {
      return query.state.status === 'success';
    },
  },
};

// Initialize persistence
if (typeof window !== 'undefined') {
  persistQueryClient(persistOptions);
}

/**
 * Get cache config for a specific query key
 */
export function getCacheConfig(queryKey: string) {
  // Extract the base key
  const baseKey = Array.isArray(queryKey) ? queryKey[0] : queryKey;

  // Return specific config or default
  return (
    CACHE_CONFIG[baseKey as keyof typeof CACHE_CONFIG] || {
      staleTime: 1000 * 60 * 5,
      cacheTime: 1000 * 60 * 30,
    }
  );
}

// Every query root whose data is derived from transactions (lists, balances, totals, reports).
// Add a new root here when a new screen reads transaction-derived data.
const TRANSACTION_DERIVED_ROOTS: ReadonlySet<unknown> = new Set([
  'transactions',
  'transaction-source',
  'duplicates',
  'ledger',
  'accounts',
  'account',
  'unified-balances',
  'balance-snapshots',
  'dashboard',
  'analytics',
  'analytics-overview',
  'trends',
  'comparison',
  'category-stats',
  'insights',
  'budgets',
  'budget-progress',
  'budget-alerts',
  'budgets-by-month',
  'monthly-summaries',
  'reports',
  'reportPreview',
  'generatedReports',
  'investments',
  'data-quality-metrics',
  'lend-borrow-summary',
  'group-balances',
  'groups',
]);

/**
 * Refresh everything that depends on transactions. Call after ANY transaction write
 * (create/update/delete/bulk/import/revert/split/transfer) instead of invalidating keys by hand.
 */
export function invalidateTransactionData(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    predicate: (query) => TRANSACTION_DERIVED_ROOTS.has(query.queryKey[0]),
  });
}

/**
 * Invalidate related queries
 * Smart invalidation to minimize unnecessary refetches
 */
export function invalidateRelatedQueries(
  queryClient: QueryClient,
  mutationType: 'transaction' | 'account' | 'budget' | 'category',
) {
  switch (mutationType) {
    case 'transaction':
      invalidateTransactionData(queryClient);
      break;

    case 'account':
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
      break;

    case 'budget':
      queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
      break;

    case 'category':
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
      break;
  }
}

/**
 * Prefetch common data
 * Use this for navigation patterns
 */
export async function prefetchDashboardData(
  queryClient: QueryClient,
  api: {
    getDashboard: () => Promise<unknown>;
    getAccounts: () => Promise<unknown>;
    getTransactions: (params: { limit: number }) => Promise<unknown>;
  },
) {
  // Prefetch in parallel
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.dashboard.all,
      queryFn: api.getDashboard,
      staleTime: CACHE_CONFIG.dashboard.staleTime,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.accounts.all,
      queryFn: api.getAccounts,
      staleTime: CACHE_CONFIG.accounts.staleTime,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.transactions.list({ limit: 10 }),
      queryFn: () => api.getTransactions({ limit: 10 }),
      staleTime: CACHE_CONFIG.transactions.staleTime,
    }),
  ]);
}

/**
 * Clear all cache
 */
export function clearAllCache(queryClient: QueryClient) {
  queryClient.clear();
  localStorage.removeItem('fms-query-cache');
}

export default queryClient;
