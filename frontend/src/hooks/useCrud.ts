import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCacheConfig, invalidateRelatedQueries } from '@config/queryClient';

// Note: Our API responses are unwrapped by the axios interceptor
// So we receive T directly, not { data: T }
export interface CrudApi<T> {
  getAll: (params?: Record<string, unknown>) => Promise<T[]>;
  getOne?: (id: string) => Promise<T>;
  create: (data: Partial<T>) => Promise<T>;
  update: (id: string, data: Partial<T>) => Promise<T>;
  delete: (id: string) => Promise<void>;
}

// Alternative interface for APIs that return wrapped responses
export interface CrudApiWrapped<T> {
  getAll: (params?: Record<string, unknown>) => any;
  getOne?: (id: string) => any;
  create: (data: Partial<T>) => any;
  update: (id: string, data: Partial<T>) => any;
  delete: (id: string) => any;
}

interface UseCrudOptions<T> {
  queryKey: string;
  api: CrudApi<T>;
  queryParams?: Record<string, unknown>;
  queryOptions?: Omit<UseQueryOptions<T[]>, 'queryKey' | 'queryFn'>;
  enableOptimistic?: boolean;
  relatedQueryType?: 'transaction' | 'account' | 'budget' | 'category';
}

/**
 * Reusable CRUD hook with optimistic updates and smart caching
 */
export function useCrud<T extends { id?: string }>({
  queryKey,
  api,
  queryParams,
  queryOptions,
  enableOptimistic = true,
  relatedQueryType,
}: UseCrudOptions<T>) {
  const queryClient = useQueryClient();

  // Get cache config for this query type
  const cacheConfig = getCacheConfig(queryKey);

  // Get all items with optimized cache configuration
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [queryKey, queryParams],
    queryFn: () => api.getAll(queryParams),
    staleTime: cacheConfig.staleTime,
    gcTime: cacheConfig.cacheTime,
    ...queryOptions,
  });

  // Create mutation with optimistic updates
  const createMutation = useMutation({
    // Wrapped: React Query passes a context object as a second argument.
    mutationFn: (data: Partial<T>) => api.create(data),
    onMutate: async (newItem) => {
      if (!enableOptimistic) return;

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: [queryKey] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<T[]>([queryKey, queryParams]);

      // Optimistically update
      if (previousData) {
        const optimisticItem = {
          ...newItem,
          id: `temp-${Date.now()}`,
          __optimistic: true,
        } as unknown as T;

        queryClient.setQueryData<T[]>([queryKey, queryParams], [optimisticItem, ...previousData]);
      }

      return { previousData };
    },
    onError: (err, newItem, context) => {
      if (context?.previousData) {
        queryClient.setQueryData([queryKey, queryParams], context.previousData);
      }
      toast.error('Failed to create item. Please try again.');
    },
    onSuccess: (result, variables, context) => {
      if (enableOptimistic && context?.previousData) {
        // Replace optimistic item with real data
        const previousData = context.previousData;
        queryClient.setQueryData<T[]>(
          [queryKey, queryParams],
          previousData.map((item: any) => (item.__optimistic ? result : item)),
        );
      }

      // Invalidate related queries
      if (relatedQueryType) {
        invalidateRelatedQueries(queryClient, relatedQueryType);
      } else {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
      }
    },
  });

  // Update mutation with optimistic updates
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<T> }) => api.update(id, data),
    onMutate: async ({ id, data: updateData }) => {
      if (!enableOptimistic) return;

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: [queryKey] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<T[]>([queryKey, queryParams]);

      // Optimistically update
      if (previousData) {
        queryClient.setQueryData<T[]>(
          [queryKey, queryParams],
          previousData.map((item) =>
            item.id === id ? { ...item, ...updateData, __optimistic: true } : item,
          ),
        );
      }

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData([queryKey, queryParams], context.previousData);
      }
      toast.error('Failed to update item. Please try again.');
    },
    onSuccess: () => {
      // Invalidate related queries
      if (relatedQueryType) {
        invalidateRelatedQueries(queryClient, relatedQueryType);
      } else {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
      }
    },
  });

  // Delete mutation with optimistic updates
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(id),
    onMutate: async (id) => {
      if (!enableOptimistic) return;

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: [queryKey] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<T[]>([queryKey, queryParams]);

      // Optimistically update
      if (previousData) {
        queryClient.setQueryData<T[]>(
          [queryKey, queryParams],
          previousData.filter((item) => item.id !== id),
        );
      }

      return { previousData };
    },
    onError: (err, id, context) => {
      if (context?.previousData) {
        queryClient.setQueryData([queryKey, queryParams], context.previousData);
      }
      toast.error('Failed to delete item. Please try again.');
    },
    onSuccess: () => {
      // Invalidate related queries
      if (relatedQueryType) {
        invalidateRelatedQueries(queryClient, relatedQueryType);
      } else {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
      }
    },
  });

  return {
    // Data - API responses are already unwrapped
    data,
    isLoading,
    error,
    refetch,

    // Mutations
    create: createMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    delete: deleteMutation.mutateAsync,

    // Mutation states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isMutating: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,

    // Raw mutations for advanced use
    createMutation,
    updateMutation,
    deleteMutation,
  };
}
