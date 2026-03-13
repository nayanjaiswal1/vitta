/**
 * Advanced URL-based filter hook with API query building
 * Combines useUrlFilters patterns with query string building
 */

import { useSearchParams } from 'react-router-dom';
import { useCallback, useMemo } from 'react';
import {
  serializeFilterValue,
  parseFilterValue,
  filtersToSearchParams,
  searchParamsToFilters,
  hasActiveFilters,
  countActiveFilters,
  buildQueryString,
  cleanFilters,
  type FilterValue,
} from '@/utils/filter-parsing';

/**
 * Configuration for a single filter parameter
 */
export interface FilterParamConfig<T> {
  key: keyof T;
  type: 'string' | 'number' | 'boolean' | 'array' | 'dateRange' | 'numberRange';
  prefix?: string; // For range params (e.g., 'minAmount' -> prefix + 'Amount')
}

/**
 * Options for useUrlFiltersAdvanced hook
 */
export interface UseUrlFiltersOptions<T extends Record<string, FilterValue>> {
  /** Optional config for parsing complex filter types */
  config?: FilterParamConfig<T>[];
  /** Default values for filters */
  defaults?: Partial<T>;
  /** Whether to replace (true) or merge (false) when setting filters */
  replace?: boolean;
}

/**
 * Advanced hook for URL-based filtering with:
 * - Type-safe filter parsing
 * - Built-in query string building
 * - Support for date ranges and number ranges
 * - Configurable filter definitions
 */
export function useUrlFiltersAdvanced<T extends Record<string, FilterValue>>(
  options: UseUrlFiltersOptions<T> = {},
) {
  const { config, defaults = {} as Partial<T>, replace = true } = options;
  const [searchParams, setSearchParams] = useSearchParams();

  // Parse filters from URL with defaults applied
  const filters = useMemo(() => {
    const urlFilters = searchParamsToFilters<T>(searchParams);
    return { ...defaults, ...urlFilters };
  }, [searchParams, defaults]);

  // Set a single filter value
  const setFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K] | null | undefined) => {
      const newParams = filtersToSearchParams({ [key]: value }, searchParams);
      setSearchParams(newParams, { replace });
    },
    [searchParams, setSearchParams, replace],
  );

  // Set multiple filters at once
  const setFilters = useCallback(
    (updates: Partial<T>) => {
      const newParams = filtersToSearchParams(updates, searchParams);
      setSearchParams(newParams, { replace });
    },
    [searchParams, setSearchParams, replace],
  );

  // Clear a single filter (reset to default or remove)
  const clearFilter = useCallback(
    <K extends keyof T>(key: K) => {
      const newParams = filtersToSearchParams({ [key]: null }, searchParams);
      setSearchParams(newParams, { replace });
    },
    [searchParams, setSearchParams, replace],
  );

  // Clear all filters (or reset to defaults)
  const clearFilters = useCallback(() => {
    if (Object.keys(defaults).length > 0) {
      // Set to defaults instead of clearing completely
      const newParams = filtersToSearchParams(defaults as Record<string, FilterValue>);
      setSearchParams(newParams, { replace });
    } else {
      setSearchParams(new URLSearchParams(), { replace });
    }
  }, [setSearchParams, defaults, replace]);

  // Check if any filters are active (different from defaults)
  const hasFilters = useMemo(
    () => hasActiveFilters(filters as Record<string, FilterValue>),
    [filters],
  );

  // Count active filters
  const filterCount = useMemo(
    () => countActiveFilters(filters as Record<string, FilterValue>),
    [filters],
  );

  // Build query string for API calls
  const queryString = useMemo(() => {
    const cleaned = cleanFilters(filters);
    return buildQueryString(cleaned);
  }, [filters]);

  // Get filters as plain object (useful for API calls)
  const filterParams = useMemo(() => cleanFilters(filters), [filters]);

  return {
    filters,
    setFilter,
    setFilters,
    clearFilter,
    clearFilters,
    hasFilters,
    filterCount,
    queryString,
    filterParams,
    searchParams,
  };
}

/**
 * Helper to create a typed URL filter hook with predefined config
 */
export function createUrlFilterHook<T extends Record<string, FilterValue>>(
  defaultFilters: Partial<T> = {} as Partial<T>,
  config?: FilterParamConfig<T>[],
) {
  return function useTypedUrlFilters() {
    return useUrlFiltersAdvanced<T>({ defaults: defaultFilters, config });
  };
}
