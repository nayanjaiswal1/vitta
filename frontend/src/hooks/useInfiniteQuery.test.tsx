import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import {
  useInfiniteQuery,
  createInfiniteQueryKeys,
  createInfiniteQueryHook,
} from './useInfiniteQuery';

// Mock queryClient configuration
vi.mock('@config/queryClient', () => ({
  getCacheConfig: vi.fn(() => ({
    staleTime: 5000,
    cacheTime: 300000,
  })),
}));

interface TestItem {
  id: string;
  name: string;
  value: number;
}

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useInfiniteQuery', () => {
  describe('cursor-based pagination', () => {
    it('should fetch initial page with cursor: null', async () => {
      const mockApiFn = vi.fn().mockResolvedValue({
        items: [{ id: '1', name: 'Item 1', value: 100 }],
        nextCursor: 'cursor-2',
        hasMore: true,
      });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'cursor',
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(mockApiFn).toHaveBeenCalledWith({ cursor: null });
      expect(result.current.items).toEqual([{ id: '1', name: 'Item 1', value: 100 }]);
      expect(result.current.hasMore).toBe(true);
    });

    it('should fetch next page with cursor when fetchNextPage is called', async () => {
      const mockApiFn = vi
        .fn()
        .mockResolvedValueOnce({
          items: [{ id: '1', name: 'Item 1', value: 100 }],
          nextCursor: 'cursor-2',
          hasMore: true,
        })
        .mockResolvedValueOnce({
          items: [{ id: '2', name: 'Item 2', value: 200 }],
          nextCursor: null,
          hasMore: false,
        });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'cursor',
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      await result.current.fetchNextPage();

      await waitFor(() => {
        expect(result.current.items.length).toBe(2);
      });

      expect(mockApiFn).toHaveBeenLastCalledWith({ cursor: 'cursor-2' });
      expect(result.current.items).toEqual([
        { id: '1', name: 'Item 1', value: 100 },
        { id: '2', name: 'Item 2', value: 200 },
      ]);
      expect(result.current.hasMore).toBe(false);
    });

    it('should handle empty response', async () => {
      const mockApiFn = vi.fn().mockResolvedValue({
        items: [],
        nextCursor: null,
        hasMore: false,
      });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'cursor',
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.items).toEqual([]);
      expect(result.current.hasMore).toBe(false);
    });
  });

  describe('offset-based pagination', () => {
    it('should fetch initial page with page and pageSize', async () => {
      const mockApiFn = vi.fn().mockResolvedValue({
        items: [{ id: '1', name: 'Item 1', value: 100 }],
        total: 50,
        page: 1,
        pageSize: 20,
        hasMore: true,
      });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'offset',
            pageSize: 20,
            initialPage: 1,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(mockApiFn).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
      expect(result.current.items).toEqual([{ id: '1', name: 'Item 1', value: 100 }]);
      expect(result.current.hasMore).toBe(true);
    });

    it('should fetch next page with incremented page number', async () => {
      const mockApiFn = vi
        .fn()
        .mockResolvedValueOnce({
          items: [{ id: '1', name: 'Item 1', value: 100 }],
          total: 50,
          page: 1,
          pageSize: 20,
          hasMore: true,
        })
        .mockResolvedValueOnce({
          items: [{ id: '2', name: 'Item 2', value: 200 }],
          total: 50,
          page: 2,
          pageSize: 20,
          hasMore: true,
        });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'offset',
            pageSize: 20,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      await result.current.fetchNextPage();

      await waitFor(() => {
        expect(result.current.items.length).toBe(2);
      });

      expect(mockApiFn).toHaveBeenLastCalledWith({ page: 2, pageSize: 20 });
      expect(result.current.items).toEqual([
        { id: '1', name: 'Item 1', value: 100 },
        { id: '2', name: 'Item 2', value: 200 },
      ]);
    });

    it('should set hasMore to false when no more pages', async () => {
      const mockApiFn = vi.fn().mockResolvedValue({
        items: [{ id: '1', name: 'Item 1', value: 100 }],
        total: 20,
        page: 1,
        pageSize: 20,
        hasMore: false,
      });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'offset',
            pageSize: 20,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.hasMore).toBe(false);
    });
  });

  describe('reset functionality', () => {
    it('should refetch data when reset is called', async () => {
      let callCount = 0;
      const mockApiFn = vi.fn().mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          items: [{ id: `${callCount}`, name: `Item ${callCount}`, value: callCount * 100 }],
          nextCursor: callCount < 3 ? `cursor-${callCount + 1}` : null,
          hasMore: callCount < 3,
        });
      });

      const { result } = renderHook(
        () =>
          useInfiniteQuery({
            queryKey: ['test-items'],
            queryFn: mockApiFn,
            paginationType: 'cursor',
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      await result.current.fetchNextPage();
      await waitFor(() => expect(result.current.items.length).toBe(2));

      result.current.reset();

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(callCount).toBe(3);
    });
  });
});

describe('createInfiniteQueryKeys', () => {
  it('should create query key factory', () => {
    const keys = createInfiniteQueryKeys('transactions');

    expect(keys.all).toEqual(['transactions']);
    expect(keys.lists.all).toEqual(['transactions', 'lists']);
    expect(keys.lists.byFilter({ status: 'completed' })).toEqual([
      'transactions',
      'lists',
      { status: 'completed' },
    ]);
    expect(keys.infinite.all).toEqual(['transactions', 'infinite']);
    expect(keys.infinite.byFilter({ status: 'pending' })).toEqual([
      'transactions',
      'infinite',
      { status: 'pending' },
    ]);
    expect(keys.details.byId('123')).toEqual(['transactions', 'details', '123']);
  });

  it('should handle undefined filter', () => {
    const keys = createInfiniteQueryKeys('transactions');

    expect(keys.infinite.byFilter()).toEqual(['transactions', 'infinite', undefined]);
    expect(keys.infinite.byFilter(undefined)).toEqual(['transactions', 'infinite', undefined]);
  });
});

describe('createInfiniteQueryHook', () => {
  it('should create a typed infinite query hook', async () => {
    interface TestFilter {
      status?: string;
    }

    const mockApiFn = vi.fn().mockResolvedValue({
      items: [{ id: '1', name: 'Item 1', value: 100 }],
      nextCursor: null,
      hasMore: false,
    });

    const useTestInfinite = createInfiniteQueryHook<TestItem, TestFilter>({
      baseKey: 'test-items',
      apiFn: mockApiFn,
      paginationType: 'cursor',
    });

    const { result } = renderHook(() => useTestInfinite({ status: 'active' }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockApiFn).toHaveBeenCalledWith({ status: 'active', cursor: null });
    expect(result.current.items).toEqual([{ id: '1', name: 'Item 1', value: 100 }]);
  });
});
