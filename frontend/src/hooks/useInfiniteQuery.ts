import {
  useInfiniteQuery as useInfiniteQueryOriginal,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
  InfiniteData,
} from '@tanstack/react-query';
import { getCacheConfig } from '@config/queryClient';

/**
 * Pagination type - supports cursor or offset-based pagination
 */
export type PaginationType = 'cursor' | 'offset';

/**
 * Standard cursor-based pagination response
 */
export interface CursorPageResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

/**
 * Standard offset-based pagination response
 */
export interface OffsetPageResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/**
 * Infinite query hook options
 */
export interface UseInfiniteQueryHookOptions<
  TQueryFnData = CursorPageResponse<unknown> | OffsetPageResponse<unknown>,
  TError = unknown,
  TData = TQueryFnData,
  TQueryKey extends readonly unknown[] = readonly unknown[],
> {
  /**
   * Query key for React Query
   */
  queryKey: TQueryKey;

  /**
   * Query function that receives pagination params
   * For cursor pagination: receives { cursor: string | null, ...params }
   * For offset pagination: receives { page: number, pageSize: number, ...params }
   */
  queryFn: (params: Record<string, unknown>) => Promise<TQueryFnData>;

  /**
   * Pagination type - cursor or offset based
   * @default 'cursor'
   */
  paginationType?: PaginationType;

  /**
   * Number of items per page for offset pagination
   * @default 20
   */
  pageSize?: number;

  /**
   * Initial page number for offset pagination
   * @default 1
   */
  initialPage?: number;

  /**
   * Cache config key - uses predefined staleTime/cacheTime if provided
   * Otherwise uses default React Query settings
   */
  cacheConfigKey?: string;

  /**
   * Additional query options to override defaults
   */
  options?: Omit<
    UseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
    'queryKey' | 'queryFn' | 'getNextPageParam' | 'getPreviousPageParam'
  >;

  /**
   * Enable fetching next page on mount if data is empty
   * @default true
   */
  fetchOnMount?: boolean;
}

/**
 * Reusable infinite query hook
 * Supports both cursor-based and offset-based pagination
 * Integrates with the existing cache configuration
 */
export function useInfiniteQuery<
  TQueryFnData = CursorPageResponse<unknown> | OffsetPageResponse<unknown>,
  TError = unknown,
  TData = TQueryFnData,
  TQueryKey extends readonly unknown[] = readonly unknown[],
>(
  options: UseInfiniteQueryHookOptions<TQueryFnData, TError, TData, TQueryKey>,
): UseInfiniteQueryResult<TData, TError> & {
  /**
   * Flattened array of all items from all pages
   */
  items: unknown[];
  /**
   * Whether there are more pages to fetch
   */
  hasMore: boolean;
  /**
   * Reset to first page
   */
  reset: () => void;
} {
  const {
    queryKey,
    queryFn,
    paginationType = 'cursor',
    pageSize = 20,
    initialPage = 1,
    cacheConfigKey,
    options: queryOptions = {},
    fetchOnMount = true,
  } = options;

  // Get cache config if provided
  const cacheConfig = cacheConfigKey ? getCacheConfig(cacheConfigKey) : null;

  const result = useInfiniteQueryOriginal<TQueryFnData, TError, TData, TQueryKey>({
    queryKey: queryKey as any,
    queryFn: async ({ pageParam }) => {
      let pageParams: Record<string, unknown>;

      if (paginationType === 'cursor') {
        // Cursor-based: use pageParam as cursor
        pageParams = { cursor: pageParam as string | null };
      } else {
        // Offset-based: use pageParam as page number
        const page = (pageParam as number) ?? initialPage;
        pageParams = { page, pageSize };
      }

      return queryFn(pageParams);
    },
    initialPageParam: paginationType === 'offset' ? initialPage : null,
    getNextPageParam: (lastPage: any) => {
      if (paginationType === 'cursor') {
        const response = lastPage as CursorPageResponse<unknown>;
        return response.nextCursor ?? undefined;
      } else {
        const response = lastPage as OffsetPageResponse<unknown>;
        return response.hasMore ? (response.page ?? initialPage) + 1 : undefined;
      }
    },
    getPreviousPageParam: (firstPage: any) => {
      if (paginationType === 'offset') {
        const response = firstPage as OffsetPageResponse<unknown>;
        return response.page > 1 ? response.page - 1 : undefined;
      }
      return undefined;
    },
    staleTime: cacheConfig?.staleTime,
    gcTime: cacheConfig?.cacheTime,
    ...queryOptions,
  } as any);

  // Flatten items from all pages
  const flattenItems = (): unknown[] => {
    const data = result.data as InfiniteData<TQueryFnData> | undefined;
    if (!data?.pages) return [];

    return data.pages.flatMap((page: any) => {
      if (paginationType === 'cursor') {
        return (page as CursorPageResponse<unknown>).items;
      } else {
        return (page as OffsetPageResponse<unknown>).items;
      }
    });
  };

  // Check if there are more pages
  const hasMore = (): boolean => {
    const data = result.data as InfiniteData<TQueryFnData> | undefined;
    if (!data?.pages?.length) return fetchOnMount;

    const lastPage = data.pages[data.pages.length - 1] as any;
    if (paginationType === 'cursor') {
      return (lastPage as CursorPageResponse<unknown>).hasMore;
    } else {
      return (lastPage as OffsetPageResponse<unknown>).hasMore;
    }
  };

  // Reset to first page - just refetch
  const reset = () => {
    result.refetch();
  };

  return {
    ...result,
    items: flattenItems(),
    hasMore: hasMore(),
    reset,
  } as UseInfiniteQueryResult<TData, TError> & {
    items: unknown[];
    hasMore: boolean;
    reset: () => void;
  };
}

/**
 * Helper function to create infinite query key factory
 * Usage: const keys = createInfiniteQueryKeys('transactions');
 * keys.all = ['transactions']
 * keys.lists = { all: ['transactions', 'lists'], byFilter: (filter) => [...] }
 * keys.infinite = { all: ['transactions', 'infinite'], byFilter: (filter) => [...] }
 */
export function createInfiniteQueryKeys<TFilter extends Record<string, any> = Record<string, any>>(
  baseKey: string,
) {
  return {
    all: [baseKey] as const,
    lists: {
      all: [baseKey, 'lists'] as const,
      byFilter: (filter?: TFilter) => [baseKey, 'lists', filter] as const,
    },
    infinite: {
      all: [baseKey, 'infinite'] as const,
      byFilter: (filter?: TFilter) => [baseKey, 'infinite', filter] as const,
    },
    details: {
      all: [baseKey, 'details'] as const,
      byId: (id: string) => [baseKey, 'details', id] as const,
    },
  };
}

/**
 * Helper type for creating infinite query API functions
 */
export type InfiniteQueryApiFn<TParams extends Record<string, any>, TResponse> = (
  params: (TParams & { cursor?: string | null }) | (TParams & { page?: number; pageSize?: number }),
) => Promise<TResponse>;

/**
 * Create a ready-to-use infinite query hook for a specific entity
 * Combines useInfiniteQuery with type-safe query key factory
 */
export function createInfiniteQueryHook<
  TItem,
  TFilter extends Record<string, any> = Record<string, any>,
>(options: {
  /** Base query key */
  baseKey: string;
  /** API function for fetching paginated data */
  apiFn: InfiniteQueryApiFn<TFilter, CursorPageResponse<TItem> | OffsetPageResponse<TItem>>;
  /** Pagination type */
  paginationType?: PaginationType;
  /** Default page size */
  pageSize?: number;
  /** Cache config key */
  cacheConfigKey?: string;
}) {
  const keys = createInfiniteQueryKeys<TFilter>(options.baseKey);

  return function useEntityInfiniteQuery(
    filter?: TFilter,
    queryOptions?: Omit<
      UseInfiniteQueryOptions<
        CursorPageResponse<TItem> | OffsetPageResponse<TItem>,
        unknown,
        CursorPageResponse<TItem> | OffsetPageResponse<TItem>,
        readonly unknown[]
      >,
      'queryKey' | 'queryFn'
    >,
  ) {
    return useInfiniteQuery({
      queryKey: keys.infinite.byFilter(filter),
      queryFn: (params) => options.apiFn({ ...filter, ...params } as any),
      paginationType: options.paginationType ?? 'cursor',
      pageSize: options.pageSize ?? 20,
      cacheConfigKey: options.cacheConfigKey,
      options: queryOptions,
    });
  };
}

export default useInfiniteQuery;
