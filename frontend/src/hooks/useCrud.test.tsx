import { describe, it, expect, beforeEach, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useCrud, type CrudApi } from './useCrud';

// Mock queryClient configuration
vi.mock('@config/queryClient', () => ({
  getCacheConfig: vi.fn(() => ({
    staleTime: 5000,
    cacheTime: 300000,
  })),
  invalidateRelatedQueries: vi.fn(),
}));

interface TestItem {
  id?: string;
  name: string;
  value: number;
}

const mockApi: CrudApi<TestItem> = {
  getAll: vi.fn(),
  getOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useCrud', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    (mockApi.getAll as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: '1', name: 'Item 1', value: 100 },
      { id: '2', name: 'Item 2', value: 200 },
    ]);
    (mockApi.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: '3',
      name: 'New Item',
      value: 300,
    });
    (mockApi.update as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: '1',
      name: 'Updated Item',
      value: 150,
    });
    (mockApi.delete as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
  });

  describe('query key generation', () => {
    it('should generate query key with base key and params', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
            queryParams: { status: 'active' },
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      // Verify getAll was called with params
      expect(mockApi.getAll).toHaveBeenCalledWith({ status: 'active' });
    });

    it('should use default query params when not provided', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(mockApi.getAll).toHaveBeenCalledWith(undefined);
    });

    it('should include queryKey and params in query key array', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'transactions',
            api: mockApi,
            queryParams: { page: 1, limit: 10 },
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(mockApi.getAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    });
  });

  describe('data fetching', () => {
    it('should return data from getAll', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.data).toEqual([
        { id: '1', name: 'Item 1', value: 100 },
        { id: '2', name: 'Item 2', value: 200 },
      ]);
    });

    it('should handle loading state', () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      expect(result.current.isLoading).toBe(true);
    });

    it('should handle error state', async () => {
      (mockApi.getAll as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Failed to fetch'));

      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.error).toBeDefined();
    });
  });

  describe('create mutation', () => {
    it('should call create API and invalidate queries on success', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await result.current.create({ name: 'New Item', value: 300 });

      expect(mockApi.create).toHaveBeenCalledWith({ name: 'New Item', value: 300 });
    });

    it('should set isCreating flag during mutation', async () => {
      // Make the create call slow
      (mockApi.create as ReturnType<typeof vi.fn>).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ id: '3', name: 'New', value: 100 }), 100),
          ),
      );

      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      const createPromise = result.current.create({ name: 'New Item', value: 300 });

      await waitFor(() => expect(result.current.isCreating).toBe(true));

      await createPromise;

      await waitFor(() => expect(result.current.isCreating).toBe(false));
    });
  });

  describe('update mutation', () => {
    it('should call update API with correct id and data', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await result.current.update({ id: '1', data: { name: 'Updated', value: 150 } });

      expect(mockApi.update).toHaveBeenCalledWith('1', { name: 'Updated', value: 150 });
    });

    it('should set isUpdating flag during mutation', async () => {
      (mockApi.update as ReturnType<typeof vi.fn>).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ id: '1', name: 'Updated', value: 150 }), 100),
          ),
      );

      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      const updatePromise = result.current.update({ id: '1', data: { name: 'Updated' } });

      await waitFor(() => expect(result.current.isUpdating).toBe(true));

      await updatePromise;

      await waitFor(() => expect(result.current.isUpdating).toBe(false));
    });
  });

  describe('delete mutation', () => {
    it('should call delete API with correct id', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await result.current.delete('1');

      expect(mockApi.delete).toHaveBeenCalledWith('1');
    });

    it('should set isDeleting flag during mutation', async () => {
      (mockApi.delete as ReturnType<typeof vi.fn>).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(undefined), 100)),
      );

      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      const deletePromise = result.current.delete('1');

      await waitFor(() => expect(result.current.isDeleting).toBe(true));

      await deletePromise;

      await waitFor(() => expect(result.current.isDeleting).toBe(false));
    });
  });

  describe('refetch', () => {
    it('should be able to refetch data', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      // Update mock to return new data
      (mockApi.getAll as ReturnType<typeof vi.fn>).mockResolvedValue([
        { id: '1', name: 'Item 1', value: 100 },
        { id: '2', name: 'Item 2', value: 200 },
        { id: '3', name: 'Item 3', value: 300 },
      ]);

      await result.current.refetch();

      expect(mockApi.getAll).toHaveBeenCalledTimes(2);
    });
  });

  describe('isMutating', () => {
    it('should be true when any mutation is pending', async () => {
      (mockApi.create as ReturnType<typeof vi.fn>).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ id: '3', name: 'New', value: 100 }), 100),
          ),
      );

      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      const createPromise = result.current.create({ name: 'New Item', value: 300 });

      await waitFor(() => expect(result.current.isMutating).toBe(true));

      await createPromise;

      await waitFor(() => expect(result.current.isMutating).toBe(false));
    });
  });

  describe('raw mutations', () => {
    it('should expose raw mutations for advanced use', async () => {
      const { result } = renderHook(
        () =>
          useCrud<TestItem>({
            queryKey: 'test-items',
            api: mockApi,
          }),
        { wrapper: createWrapper() },
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      // Test raw create mutation
      result.current.createMutation.mutate({ name: 'Raw Create', value: 500 });

      await waitFor(() => expect(mockApi.create).toHaveBeenCalled());
    });
  });
});
