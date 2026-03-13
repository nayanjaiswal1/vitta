/**
 * Filter utilities - Shared filter parsing, building, and management
 * @packageDocumentation
 */

// Core parsing utilities
export {
  serializeFilterValue,
  parseFilterValue,
  filtersToSearchParams,
  searchParamsToFilters,
  parseDateRange,
  parseNumberRange,
  buildQueryString,
  hasActiveFilters,
  countActiveFilters,
  cleanFilters,
  mergeFilters,
  type FilterValue,
  type NumberRange,
  type DateRangeFilter,
} from './filter-parsing';

// Advanced URL filter hook
export {
  useUrlFiltersAdvanced,
  createUrlFilterHook,
  type FilterParamConfig,
  type UseUrlFiltersOptions,
} from './useUrlFiltersAdvanced';

// Filter configuration builders
export {
  createTextFilter,
  createSelectFilter,
  createSelectFilterFromData,
  createDateRangeFilter,
  createNumberRangeFilter,
  createBooleanFilter,
  createFilterConfigs,
  transactionFilters,
  dateRangePresets,
  statusPresets,
  sortOrderPresets,
  type FilterDefinition,
} from './filter-builders';
