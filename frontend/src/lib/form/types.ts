import { z } from 'zod';
import { FieldValues, Path, UseFormReturn } from 'react-hook-form';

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

export interface SelectOption {
  value: string | number;
  label: string;
  color?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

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

export interface FieldCondition {
  field: string;
  equals?: string | number | boolean;
  notEquals?: string | number | boolean;
  contains?: string;
  gt?: number;
  lt?: number;
  isEmpty?: boolean;
  isNotEmpty?: boolean;
}

export interface FieldConfig<TFieldValues extends Record<string, any> = any> {
  name: keyof TFieldValues & string;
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
  grid?: {
    col?: number;
    row?: number;
    colSpan?: number;
    rowSpan?: number;
  };
  condition?: FieldCondition | ((values: Partial<TFieldValues>) => boolean);
  onChange?: (value: any, form: any) => void;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
  component?: string;
  props?: Record<string, any>;
}

export interface FormSection<TFieldValues extends Record<string, any> = any> {
  title?: string;
  description?: string;
  fields: FieldConfig<TFieldValues>[];
  columns?: number;
  condition?: FieldCondition | ((values: Partial<TFieldValues>) => boolean);
}

export interface FormConfig<TFieldValues extends Record<string, any> = any> {
  id?: string;
  title?: string;
  description?: string;
  sections: FormSection<TFieldValues>[];
  schema: z.ZodSchema<TFieldValues>;
  defaultValues?: Partial<TFieldValues>;
  mode?: 'create' | 'edit' | 'filter' | 'search';
}

export interface FormSubmitOptions<TFieldValues extends Record<string, any> = any> {
  onSuccess?: (data: TFieldValues) => void;
  onError?: (error: Error) => void;
  transform?: (data: TFieldValues) => any;
}

export interface FilterConfig<
  TFieldValues extends Record<string, any> = any,
> extends FormConfig<TFieldValues> {
  onClear?: () => void;
  clearButtonLabel?: string;
  applyButtonLabel?: string;
  showClearButton?: boolean;
}

export interface SearchConfig<
  TFieldValues extends Record<string, any> = any,
> extends FormConfig<TFieldValues> {
  debounceMs?: number;
  onSearch?: (data: TFieldValues) => void;
  clearOnSubmit?: boolean;
}
