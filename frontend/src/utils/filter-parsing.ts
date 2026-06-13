/**
 * Shared filter parsing and serialization utilities
 * Extracts common patterns from useUrlFilters, useTransactionFilters, etc.
 *
 * These types are also consolidated in @/types/api.types for central management.
 * Consider importing from api.types for new code.
 */

import type { DateRange } from '@/config/datePresets.config';
import type { FilterValues as ApiFilterValues } from '@/types/api.types';

/**
 * Common filter value types used across the app
 * Kept locally for backwards compatibility with existing utilities
 */
export type FilterValue =
  | string
  | number
  | boolean
  | string[]
  | DateRange
  | NumberRange
  | undefined
  | null;

export interface NumberRange {
  min?: number;
  max?: number;
}

export interface DateRangeFilter {
  start?: string;
  end?: string;
}

// Re-export from api.types for convenience
export type { FilterValues as ApiFilterValues } from '@/types/api.types';

/**
 * Serializes a filter value for URL storage
 * Handles arrays, objects, and primitives
 */
export function serializeFilterValue(value: FilterValue): string {
  if (value === undefined || value === null || value === '') {
    return '';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

/**
 * Parses a single URL parameter value back to its typed value
 * Handles JSON for arrays/objects, boolean, and number types
 */
export function parseFilterValue(value: string): FilterValue {
  if (!value || value === '') {
    return undefined;
  }

  // Try JSON first (arrays, objects)
  try {
    const parsed = JSON.parse(value);
    // Return as-is if it's an array or object
    if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) {
      return parsed;
    }
  } catch {
    // Not JSON, continue with other checks
  }

  // Boolean
  if (value === 'true') return true;
  if (value === 'false') return false;

  // Number
  if (!isNaN(Number(value)) && value !== '') {
    return Number(value);
  }

  // String
  return value;
}

/**
 * Converts a filter object to URLSearchParams
 * Filters out empty/null/undefined values
 */
export function filtersToSearchParams<T extends Record<string, FilterValue>>(
  filters: Partial<T>,
  existingParams?: URLSearchParams,
): URLSearchParams {
  const params = existingParams ? new URLSearchParams(existingParams) : new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      params.delete(key);
    } else {
      params.set(key, serializeFilterValue(value));
    }
  });

  return params;
}

/**
 * Parses URLSearchParams into a typed filter object
 */
export function searchParamsToFilters<T extends Record<string, FilterValue>>(
  searchParams: URLSearchParams,
): Partial<T> {
  const params: Partial<T> = {} as Partial<T>;

  searchParams.forEach((value, key) => {
    (params as Record<string, FilterValue>)[key] = parseFilterValue(value);
  });

  return params;
}

/**
 * Parses a date range from URL params
 * Expects separate startDate and endDate params
 */
export function parseDateRange(searchParams: URLSearchParams): DateRange | undefined {
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  if (!startDate && !endDate) {
    return undefined;
  }

  return {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  };
}

/**
 * Parses a number/amount range from URL params
 * Expects separate minAmount and maxAmount params
 */
export function parseNumberRange(
  searchParams: URLSearchParams,
  prefix = '',
): NumberRange | undefined {
  const minKey = `${prefix}minAmount`;
  const maxKey = `${prefix}maxAmount`;

  const minValue = searchParams.get(minKey);
  const maxValue = searchParams.get(maxKey);

  const min = minValue !== null ? parseFloat(minValue) : undefined;
  const max = maxValue !== null ? parseFloat(maxValue) : undefined;

  if (min === undefined && max === undefined) {
    return undefined;
  }

  return {
    min: isNaN(min) ? undefined : min,
    max: isNaN(max) ? undefined : max,
  };
}

/**
 * Builds query string from filter object for API calls
 * Removes empty values and handles proper encoding
 */
export function buildQueryString<T extends Record<string, FilterValue>>(
  filters: Partial<T>,
): string {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    if (Array.isArray(value)) {
      if (value.length > 0) {
        params.set(key, JSON.stringify(value));
      }
    } else if (typeof value === 'object') {
      // Handle DateRange or NumberRange objects
      const obj = value as Record<string, unknown>;
      Object.entries(obj).forEach(([subKey, subValue]) => {
        if (subValue !== undefined && subValue !== null && subValue !== '') {
          params.set(`${key}.${subKey}`, String(subValue));
        }
      });
    } else {
      params.set(key, String(value));
    }
  });

  return params.toString();
}

/**
 * Checks if any filters are active in an object
 */
export function hasActiveFilters(filters: Record<string, FilterValue>): boolean {
  return Object.values(filters).some(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== '' &&
      !(Array.isArray(value) && value.length === 0),
  );
}

/**
 * Counts the number of active filters
 */
export function countActiveFilters(filters: Record<string, FilterValue>): number {
  return Object.values(filters).filter(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== '' &&
      !(Array.isArray(value) && value.length === 0),
  ).length;
}

/**
 * Removes empty values from a filter object
 * Useful for cleaning up before API calls
 */
export function cleanFilters<T extends Record<string, FilterValue>>(
  filters: Partial<T>,
): Partial<T> {
  const cleaned: Partial<T> = {} as Partial<T>;

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (Array.isArray(value) && value.length === 0) {
        return;
      }
      (cleaned as Record<string, FilterValue>)[key] = value;
    }
  });

  return cleaned;
}

/**
 * Merges filter objects, with later values overriding earlier ones
 * Also removes empty values
 */
export function mergeFilters<T extends Record<string, FilterValue>>(
  ...filterObjects: Array<Partial<T> | undefined>
): Partial<T> {
  const merged: Partial<T> = {} as Partial<T>;

  filterObjects.forEach((filters) => {
    if (!filters) return;

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        (merged as Record<string, FilterValue>)[key] = value;
      }
    });
  });

  return merged;
}
