/**
 * Shared filter configuration builders
 * Common filter patterns used across features
 *
 * NOTE: Consolidated filter types are in @/types/api.types and @/types/common.types
 * Import from those locations for new code.
 */

import type { FilterConfig, FilterOption, FilterType } from '@/types/api.types';

/**
 * Shared filter configuration builders
 * Common filter patterns used across features
 */

/**
 * Creates a text search filter config
 */
export function createTextFilter(key: string, label: string, placeholder?: string): FilterConfig {
  return {
    key,
    type: 'text',
    label,
    placeholder: placeholder || `Search ${label.toLowerCase()}...`,
  };
}

/**
 * Creates a select filter config from options
 */
export function createSelectFilter(
  key: string,
  label: string,
  options: FilterOption[],
  placeholder = 'All',
): FilterConfig {
  return {
    key,
    type: 'select',
    label,
    placeholder,
    options,
  };
}

/**
 * Creates a select filter from an array of objects
 * Uses labelField and valueField to extract option data
 */
export function createSelectFilterFromData<T extends Record<string, unknown>>(
  key: string,
  label: string,
  data: T[],
  valueField: keyof T,
  labelField: keyof T,
  placeholder = 'All',
): FilterConfig {
  const options: FilterOption[] = data.map((item) => ({
    label: String(item[labelField]),
    value: String(item[valueField]),
  }));

  return {
    key,
    type: 'select',
    label,
    placeholder,
    options,
  };
}

/**
 * Creates a date range filter config
 */
export function createDateRangeFilter(key: string, label: string): FilterConfig {
  return {
    key,
    type: 'dateRange',
    label,
  };
}

/**
 * Creates a number range filter config (for amounts, etc.)
 */
export function createNumberRangeFilter(
  key: string,
  label: string,
  options?: { min?: number; max?: number; step?: number },
): FilterConfig {
  return {
    key,
    type: 'numberRange',
    label,
    min: options?.min,
    max: options?.max,
    step: options?.step,
  };
}

/**
 * Creates a boolean filter as a select (Yes/No)
 */
export function createBooleanFilter(
  key: string,
  label: string,
  trueLabel = 'Yes',
  falseLabel = 'No',
): FilterConfig {
  return {
    key,
    type: 'select',
    label,
    placeholder: `${trueLabel} or ${falseLabel}`,
    options: [
      { label: trueLabel, value: 'true' },
      { label: falseLabel, value: 'false' },
    ],
  };
}

/**
 * Common transaction filter builders
 */
export const transactionFilters = {
  /**
   * Creates type filter (income/expense)
   */
  type: () =>
    createSelectFilter('type', 'Type', [
      { label: 'Income', value: 'income' },
      { label: 'Expense', value: 'expense' },
    ]),

  /**
   * Creates account filter from accounts array
   */
  account: (accounts: Array<{ id: string; name: string }>) =>
    createSelectFilterFromData('accountId', 'Account', accounts, 'id', 'name'),

  /**
   * Creates category filter from categories array
   */
  category: (categories: Array<{ id: string; name: string }>) =>
    createSelectFilterFromData('categoryId', 'Category', categories, 'id', 'name'),

  /**
   * Creates tag filter from tags array
   */
  tag: (tags: Array<{ id: string; name: string }>) =>
    createSelectFilterFromData('tagId', 'Tag', tags, 'id', 'name', 'All Tags'),

  /**
   * Creates date range filter
   */
  dateRange: () => createDateRangeFilter('dateRange', 'Date Range'),

  /**
   * Creates amount range filter
   */
  amountRange: () => createNumberRangeFilter('amountRange', 'Amount', { min: 0, step: 0.01 }),

  /**
   * Creates search filter
   */
  search: (placeholder = 'Search transactions...') =>
    createTextFilter('search', 'Search', placeholder),
};

/**
 * Creates filter configs from a definitions object
 * Useful for generating filter UI dynamically
 */
export interface FilterDefinition {
  key: string;
  label: string;
  type: FilterType;
  options?: FilterOption[];
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}

export function createFilterConfigs(definitions: FilterDefinition[]): FilterConfig[] {
  return definitions.map((def) => {
    const config: FilterConfig = {
      key: def.key,
      label: def.label,
      type: def.type,
      placeholder: def.placeholder,
      options: def.options,
    };

    if (def.type === 'numberRange' || def.type === 'number') {
      config.min = def.min;
      config.max = def.max;
      config.step = def.step;
    }

    return config;
  });
}

/**
 * Common preset date ranges
 */
export const dateRangePresets = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7days', label: 'Last 7 days' },
  { value: 'last30days', label: 'Last 30 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'thisYear', label: 'This year' },
] as const;

/**
 * Status filter presets
 */
export const statusPresets = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
] as const;

/**
 * Sort order presets
 */
export const sortOrderPresets = [
  { value: 'desc', label: 'Descending' },
  { value: 'asc', label: 'Ascending' },
] as const;
