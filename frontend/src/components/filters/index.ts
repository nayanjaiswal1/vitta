export {
  Filters,
  type FilterConfig,
  type FilterOption,
  type FilterType,
  type FiltersProps,
} from './Filters';

// Re-export consolidated filter types from api.types for convenience
export type {
  FilterConfig,
  FilterOption,
  FilterType,
  FiltersProps,
  FilterValues,
  DateRangeFilter,
  NumberRangeFilter,
  FilterPattern,
  QueryParams,
  SortOptions,
  PaginatedResponse,
} from '@/types/api.types';
