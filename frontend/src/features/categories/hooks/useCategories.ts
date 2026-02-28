import { useCrud } from '@hooks/useCrud';
import { categoriesApi } from '@services/api';
import type { Category } from '@/types/entities';

/**
 * Hook for managing categories
 * Provides all CRUD operations and state management for categories
 */
export function useCategories() {
  return useCrud<Category>({
    queryKey: 'categories',
    api: categoriesApi,
  });
}
