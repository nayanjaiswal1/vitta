/**
 * Consolidated Form & UI Type Definitions
 *
 * This file consolidates all form-related, modal, and field component types
 * previously scattered across multiple components and files.
 *
 * Exports:
 * - Form core types (FieldType, FieldConfig, FormConfig, etc.)
 * - Component prop types (ConfigurableForm, FilterForm, SearchForm, TwoStepForm, etc.)
 * - Modal types (ModalProps, GenericEntityModalProps, EntityCrudModalProps)
 * - Field types (TextFieldProps, SelectFieldProps, SearchableSelectOption, etc.)
 * - UI component types (InputProps, BadgeProps, AlertProps)
 * - Step/Confirmation types (StepIndicatorProps, ConfirmationStepsProps, etc.)
 */

import { z } from 'zod';
import { FieldValues, Path, UseFormReturn, FieldErrors } from 'react-hook-form';
import React, { ReactNode } from 'react';
import { VariantProps } from 'class-variance-authority';

// ============================================================================
// FORM CORE TYPES
// ============================================================================

/**
 * Supported field input types for form configuration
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
 * Option format for select fields
 */
export interface SelectOption {
  value: string | number;
  label: string;
  color?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

/**
 * Conditional logic for showing/hiding fields
 */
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

/**
 * Complete field configuration for form builder
 */
export interface FieldConfig<TFieldValues extends Record<string, any> = any> {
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

/**
 * Grouping of fields within a form (sections)
 */
export interface FormSection<TFieldValues extends Record<string, any> = any> {
  title?: string;
  description?: string;
  fields: FieldConfig<TFieldValues>[];
  columns?: number;
  condition?: FieldCondition | ((values: Partial<TFieldValues>) => boolean);
  /**
   * When true, this section's fields are hidden behind a "Show more" toggle button
   * instead of a form field — independent of react-hook-form state.
   */
  collapsible?: boolean;
  /** Whether a collapsible section starts expanded. Default: false. */
  defaultExpanded?: boolean;
  /** Label for the toggle button when collapsed. Default: "Show more". */
  expandLabel?: string;
  /** Label for the toggle button when expanded. Default: "Show less". */
  collapseLabel?: string;
}

/**
 * Complete form configuration for ConfigurableForm
 */
export interface FormConfig<TFieldValues extends Record<string, any> = any> {
  id?: string;
  title?: string;
  description?: string;
  sections: FormSection<TFieldValues>[];
  schema: z.ZodSchema<TFieldValues>;
  defaultValues?: Partial<TFieldValues>;
  mode?: 'create' | 'edit' | 'filter' | 'search';
}

/**
 * Options for form submission behavior
 */
export interface FormSubmitOptions<TFieldValues extends Record<string, any> = any> {
  onSuccess?: (data: TFieldValues) => void;
  onError?: (error: Error) => void;
  transform?: (data: TFieldValues) => any;
}

/**
 * Filter-specific form configuration (extends FormConfig)
 */
export interface FilterConfig<
  TFieldValues extends Record<string, any> = any,
> extends FormConfig<TFieldValues> {
  onClear?: () => void;
  clearButtonLabel?: string;
  applyButtonLabel?: string;
  showClearButton?: boolean;
}

/**
 * Search-specific form configuration (extends FormConfig)
 */
export interface SearchConfig<
  TFieldValues extends Record<string, any> = any,
> extends FormConfig<TFieldValues> {
  debounceMs?: number;
  onSearch?: (data: TFieldValues) => void;
  clearOnSubmit?: boolean;
}

// ============================================================================
// FORM COMPONENT PROP TYPES
// ============================================================================

/**
 * Props for ConfigurableForm component
 */
export interface ConfigurableFormProps<TFieldValues extends FieldValues> {
  config: FormConfig<TFieldValues>;
  onSubmit: (data: TFieldValues) => Promise<void> | void;
  isLoading?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  onCancel?: () => void;
  className?: string;
  /**
   * Callback that fires when form dirty state changes
   * Use this with useFormProtection hook to prevent accidental close
   */
  onDirtyChange?: (isDirty: boolean) => void;
  /**
   * Callback that fires when form changes (alias for onDirtyChange)
   */
  onFormChange?: () => void;
  /**
   * Show cancel button
   */
  showCancel?: boolean;
  /**
   * If true, buttons will not be rendered (useful when modal footer handles them)
   */
  hideButtons?: boolean;
  /**
   * Function to render extra content for a specific field
   */
  renderFieldExtra?: (name: string) => React.ReactNode;
  /**
   * Extra content rendered before the configured sections (inside the FormProvider, so it
   * can use useFormContext to register/read fields not declared in config.sections).
   */
  childrenBefore?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Props for FilterForm component
 */
export interface FilterFormProps<T extends Record<string, any> = any> {
  config: FilterConfig<T>;
  onApply: (filters: T) => void;
  onClose?: () => void;
  initialValues?: Partial<T>;
  isLoading?: boolean;
  className?: string;
  showActions?: boolean;
}

/**
 * Props for SearchForm component
 */
export interface SearchFormProps<T extends Record<string, any> = any> {
  config: SearchConfig<T>;
  onSearch: (filters: T) => void;
  onClose?: () => void;
  initialValues?: Partial<T>;
  isLoading?: boolean;
  className?: string;
  placeholder?: string;
  showClearButton?: boolean;
  compact?: boolean;
}

/**
 * Props for FormField dispatcher component
 */
export interface FormFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  renderFieldExtra?: (name: string) => React.ReactNode;
}

// ============================================================================
// FIELD COMPONENT PROP TYPES
// ============================================================================

/**
 * Base props for field wrapper component
 */
export interface FieldWrapperProps {
  label: string;
  error?: string;
  required?: boolean;
  description?: string;
  children: ReactNode;
  htmlFor?: string;
}

/**
 * Props for TextField component
 */
export interface TextFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for SelectField component
 */
export interface SelectFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for DateField component
 */
export interface DateFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for CurrencyField component
 */
export interface CurrencyFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for TextAreaField component
 */
export interface TextAreaFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for CheckboxField component
 */
export interface CheckboxFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for SwitchField component
 */
export interface SwitchFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for RadioField component
 */
export interface RadioFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for ColorField component
 */
export interface ColorFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for SearchableSelectField component
 */
export interface SearchableSelectFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
}

/**
 * Props for MultiSelectField component
 */
export interface MultiSelectFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Props for CreatableMultiSelectField component
 */
export interface CreatableMultiSelectFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
}

// ============================================================================
// SELECT/MULTISELECT OPTION TYPES
// ============================================================================

/**
 * Option format for SearchableSelect component
 */
export interface SearchableSelectOption {
  value: string | number;
  label: string;
  color?: string;
}

/**
 * Option format for MultiSelect/CreatableMultiSelect components
 */
export interface MultiSelectOption {
  value: string | number;
  label: string;
  color?: string;
}

/**
 * Props for SearchableSelect component (uncontrolled select)
 */
export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  onCreateNew?: (searchQuery: string) => Promise<string> | string;
  disabled?: boolean;
  error?: string;
  allowCreate?: boolean;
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

// ============================================================================
// MODAL COMPONENT PROP TYPES
// ============================================================================

/**
 * Props for Modal component (generic wrapper)
 */
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | 'full';
  footer?: ReactNode;
  closeOnOverlayClick?: boolean;
  fullScreenOnMobile?: boolean;
  /**
   * Callback to check before closing. Return false to prevent close.
   * Use with useFormProtection hook for unsaved changes protection.
   */
  onBeforeClose?: () => boolean | Promise<boolean>;
}

/**
 * Props for GenericEntityModal component
 */
export interface GenericEntityModalProps<T> {
  /**
   * Whether the modal is open
   */
  open: boolean;

  /**
   * Callback when modal should close
   */
  onClose: () => void;

  /**
   * Entity being edited (null for create mode)
   */
  entity?: T | null;

  /**
   * Form configuration
   */
  formConfig: FormConfig<T>;

  /**
   * Submit handler
   */
  onSubmit: (data: T) => Promise<void> | void;

  /**
   * Modal title (overrides form config title)
   */
  title?: string;

  /**
   * Loading state
   */
  loading?: boolean;

  /**
   * Error message to display
   */
  error?: string | null;

  /**
   * Custom submit button label
   */
  submitLabel?: string;

  /**
   * Show cancel button
   */
  showCancel?: boolean;

  /**
   * Warn about unsaved changes
   */
  warnUnsavedChanges?: boolean;

  /**
   * Custom width
   */
  width?: 'sm' | 'md' | 'lg' | 'xl' | 'full';

  /**
   * Additional content to render above the form
   */
  headerContent?: React.ReactNode;

  /**
   * Additional content to render below the form
   */
  footerContent?: React.ReactNode;
}

/**
 * Props for EntityCrudModal component
 */
export interface EntityCrudModalProps<T> {
  /** Entity being edited (undefined/null for create mode) */
  entity?: T | null;

  /** Modal open state */
  isOpen: boolean;

  /** Close callback */
  onClose: () => void;

  /** Form configuration */
  formConfig: FormConfig<T>;

  /** API methods for create/update */
  api: {
    create: (data: Partial<T>) => Promise<any>;
    update: (id: string | number, data: Partial<T>) => Promise<any>;
  };

  /** React Query cache key */
  queryKey: any[];

  /** Entity name for labels (e.g., "Tag", "Category") */
  entityName: string;

  /** Modal size */
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

  /** Additional content above form */
  headerContent?: ReactNode;

  /** Additional content below form */
  footerContent?: ReactNode;

  /** Custom create button label */
  createLabel?: string;

  /** Custom update button label */
  updateLabel?: string;

  /** Success callback */
  onSuccess?: () => void;

  /** Error callback */
  onError?: (error: Error) => void;

  /** Transform data before submission */
  transform?: (data: Partial<T>) => Partial<T>;
}

// ============================================================================
// STEP/CONFIRMATION COMPONENT TYPES
// ============================================================================

/**
 * Step definition for TwoStepForm
 */
export interface Step {
  number: number;
  title: string;
}

/**
 * Props for TwoStepForm component
 */
export interface TwoStepFormProps {
  steps: Step[];
  currentStep: number;
  children: ReactNode;
  onStepChange?: (step: number) => void;
}

/**
 * Props for StepContent component
 */
export interface StepContentProps {
  step: number;
  currentStep: number;
  children: ReactNode;
}

/**
 * Props for StepNavigation component
 */
export interface StepNavigationProps {
  currentStep: number;
  totalSteps: number;
  onNext?: () => void;
  onBack?: () => void;
  onSubmit?: () => void;
  isNextDisabled?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  nextLabel?: string;
  backLabel?: string;
}

/**
 * Warning item for ConfirmationSteps
 */
export interface WarningItem {
  text: string;
  icon?: React.ReactNode;
}

/**
 * Props for ConfirmationSteps component
 */
export interface ConfirmationStepsProps {
  currentStep: number;
  totalSteps: number;
  warningTitle: string;
  warningItems: WarningItem[];
  onContinue: () => void;
  onCancel: () => void;
  continueLabel?: string;
  isLoading?: boolean;
}

/**
 * Props for StepIndicator component
 */
export interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

/**
 * Props for DangerButton component
 */
export interface DangerButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  label: string;
  variant?: 'primary' | 'secondary';
}

// ============================================================================
// UI COMPONENT PROP TYPES
// ============================================================================

/**
 * Props for Input component (HTML input element)
 */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: 'sm' | 'default' | 'lg';
  error?: boolean;
}

/**
 * Props for Badge component
 */
export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<any> {}

/**
 * Props for Alert component
 */
export interface AlertProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<any> {}

/**
 * Props for AlertTitle component
 */
export type AlertTitleProps = React.HTMLAttributes<HTMLHeadingElement>;

/**
 * Props for AlertDescription component
 */
export type AlertDescriptionProps = React.HTMLAttributes<HTMLParagraphElement>;

// ============================================================================
// UTILITIES & HELPERS
// ============================================================================

/**
 * Hook return type for useForm with ConfigurableForm
 */
export type FormHookReturn<TFieldValues extends FieldValues = FieldValues> =
  UseFormReturn<TFieldValues>;

/**
 * Extract field error from form errors
 */
export type FieldError = FieldErrors[string];
