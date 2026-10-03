/**
 * Common & Utility Type Consolidation
 *
 * Centralizes UI components types, filter/export utilities, and common patterns
 * that are reused across multiple features and components.
 *
 * This file serves as the single source of truth for:
 * - Filter configuration and options
 * - Export format and entity definitions
 * - Data table column and row configurations
 * - Multi-select and select components
 * - Common UI patterns and enums
 * - View mode and sorting utilities
 */

import type { ReactNode } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

// ==================== Export Types ====================

/**
 * Supported export file formats
 */
export type ExportFormat = 'csv' | 'excel' | 'pdf';

/**
 * Entity types that can be exported
 */
export type ExportEntity =
  | 'transactions'
  | 'budgets'
  | 'analytics'
  | 'accounts'
  | 'groups'
  | 'tags'
  | 'categories';

export interface ExportOptions {
  entityType: ExportEntity;
  label?: string;
  onExport?: (format: ExportFormat) => Promise<void>;
  formats?: ExportFormat[];
  variant?: 'icon' | 'button';
}

// ==================== Filter Types ====================

/**
 * Filter field type variants
 * Determines how the filter input is rendered
 */
export type FilterType = 'text' | 'select' | 'date' | 'number' | 'dateRange' | 'numberRange';

/**
 * Single option in a filter/select dropdown
 */
export interface FilterOption {
  label: string;
  value: string | number;
}

/**
 * Configuration for a single filter field
 */
export interface FilterConfig {
  key: string;
  label: string;
  type: FilterType;
  placeholder?: string;
  options?: FilterOption[];
  icon?: ReactNode;
  className?: string;
  min?: number;
  max?: number;
  step?: number;
}

/**
 * Props for the Filters component
 */
export interface FiltersProps {
  filters: FilterConfig[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  onClear?: () => void;
  className?: string;
}

// ==================== Multi-Select Types ====================

/**
 * Option item for multi-select and creatable multi-select components
 */
export interface MultiSelectOption {
  value: string | number;
  label: string;
  color?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

/**
 * Props for CreatableMultiSelect component
 */
export interface CreatableMultiSelectProps {
  value: string[];
  onChange: (value: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
  disabled?: boolean;
  error?: string;
  allowCreate?: boolean;
}

// ==================== Data Table Types ====================

/**
 * Column configuration for DataTable component
 * Defines how to render and display a single column
 */
export interface ColumnConfig<T = any> {
  key: string;
  label: string;
  render?: (value: any, row: T) => ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  /** Description for screen readers */
  ariaLabel?: string;
}

/**
 * Props for DataTable component
 * Configures table behavior, selection, and display
 */
export interface DataTableProps<T = any> {
  columns: ColumnConfig<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  emptyAction?: { label: string; onClick: () => void };
  selectable?: boolean;
  selectedIds?: string[];
  onSelectAll?: () => void;
  onSelectOne?: (id: string) => void;
  actions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
  /** Enable virtual scrolling for large datasets */
  enableVirtualScrolling?: boolean;
  /** Row height for virtual scrolling (in pixels) */
  virtualRowHeight?: number;
  /** Container height for virtual scrolling */
  virtualHeight?: string | number;
}

// ==================== View & Sorting Types ====================

/**
 * Common view mode options for list/table displays
 */
export type ViewMode = 'table' | 'grid' | 'list' | 'stacked' | 'kanban';

/**
 * Sort direction for columns and lists
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Base sort configuration
 */
export interface SortConfig {
  field: string;
  direction: SortDirection;
}

/**
 * Common pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset?: number;
}

/**
 * Pagination metadata from API responses
 */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// ==================== Form Field Types (Re-exports) ====================

/**
 * Form field type variants
 * Re-exported from lib/form/types for centralized access
 */
export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'date'
  | 'datetime-local'
  | 'color'
  | 'select'
  | 'searchable-select'
  | 'multiselect'
  | 'creatable-multiselect'
  | 'textarea'
  | 'checkbox'
  | 'radio'
  | 'switch'
  | 'currency'
  | 'percentage'
  | 'search'
  | 'custom';

/**
 * Select/dropdown option for form fields
 */
export interface SelectOption {
  value: string | number;
  label: string;
  color?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

/**
 * Configuration for a single form field
 */
export interface FieldConfig<TFieldValues extends FieldValues = FieldValues> {
  name: Path<TFieldValues>;
  label: string;
  type: FieldType;
  placeholder?: string;
  description?: string;
  defaultValue?: any;
  options?: SelectOption[];
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  className?: string;
  onChange?: (value: any, form: UseFormReturn<TFieldValues>) => void;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
  condition?: (values: Partial<TFieldValues>) => boolean;
  component?: string;
  props?: Record<string, any>;
  grid?: {
    col?: number;
    row?: number;
    colSpan?: number;
    rowSpan?: number;
  };
}

// ==================== Range Types ====================

/**
 * Date range with start and end
 */
export interface DateRange {
  start?: string; // ISO format or YYYY-MM-DD
  end?: string; // ISO format or YYYY-MM-DD
}

/**
 * Number range with min and max
 */
export interface NumberRange {
  min?: number;
  max?: number;
}

// ==================== Response Wrapper Types ====================

/**
 * Standard paginated API response
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Standard list response without pagination
 */
export interface ListResponse<T> {
  data: T[];
}

/**
 * Standard error response
 */
export interface ErrorResponse {
  statusCode: number;
  message: string;
  error?: string;
  details?: Record<string, any>;
}

// ==================== Loading & State Types ====================

/**
 * Generic loading states for async operations
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Generic async operation state
 */
export interface AsyncState<T> {
  state: LoadingState;
  data?: T;
  error?: string;
  isLoading: boolean;
}

// ==================== Action & Handler Types ====================

/**
 * Common action handler signature
 */
export type ActionHandler<T = void> = () => Promise<T> | T;

/**
 * Row action handlers for data tables
 */
export interface RowActions<T> {
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onDuplicate?: (row: T) => void;
  [key: string]: ((row: T) => void) | undefined;
}

// ==================== Validation Types ====================

/**
 * Field validation error
 */
export interface FieldError {
  field: string;
  message: string;
}

/**
 * Form validation result
 */
export interface ValidationResult {
  isValid: boolean;
  errors?: FieldError[];
}

// ==================== Modal & Dialog Types ====================

/**
 * Modal state discriminated union
 */
export type ModalState<T extends string = string> =
  | { mode: 'closed' }
  | { mode: T; data?: Record<string, any> };

/**
 * Confirm dialog options
 */
export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDangerous?: boolean;
}

// ==================== Accessibility Types ====================

/**
 * ARIA label and description for accessible components
 */
export interface AccessibilityProps {
  ariaLabel?: string;
  ariaDescription?: string;
  ariaLive?: 'polite' | 'assertive' | 'off';
}

// ==================== Theme & Style Types ====================

/**
 * Common component size options
 */
export type ComponentSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Common component variant options
 */
export type ComponentVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'ghost';

/**
 * Common color tokens
 */
export type ColorToken =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'info'
  | 'muted'
  | 'foreground'
  | 'background';

// ==================== Status & Badge Types ====================

/**
 * Generic status type
 */
export type Status = 'pending' | 'active' | 'inactive' | 'completed' | 'failed' | 'warning';

/**
 * Badge severity levels
 */
export type BadgeSeverity = 'info' | 'success' | 'warning' | 'error';

// ==================== Search & Filter State ====================

/**
 * Generic filter value type
 */
export type FilterValue =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | DateRange
  | NumberRange
  | null
  | undefined;

/**
 * Generic search/filter state
 */
export interface SearchFilterState {
  query?: string;
  filters?: Record<string, FilterValue>;
  sortBy?: string;
  sortDirection?: SortDirection;
  page?: number;
  limit?: number;
}
