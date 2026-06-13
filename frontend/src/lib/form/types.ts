/**
 * DEPRECATED: This file is maintained for backward compatibility.
 * All types have been consolidated in @/types/form.types.ts
 *
 * For new code, import from:
 * import { FieldType, FormConfig, etc. } from '@/types/form.types.ts'
 *
 * This file re-exports everything from the new consolidated location.
 */

// Re-export all form types from the new consolidated location
export {
  // Form Core Types
  type FieldType,
  type SelectOption,
  type FieldCondition,
  type FieldConfig,
  type FormSection,
  type FormConfig,
  type FormSubmitOptions,
  type FilterConfig,
  type SearchConfig,
  // Form Component Props
  type ConfigurableFormProps,
  type FilterFormProps,
  type SearchFormProps,
  type FormFieldProps,
  // Field Component Props
  type FieldWrapperProps,
  type TextFieldProps,
  type SelectFieldProps,
  type DateFieldProps,
  type CurrencyFieldProps,
  type TextAreaFieldProps,
  type CheckboxFieldProps,
  type SwitchFieldProps,
  type RadioFieldProps,
  type ColorFieldProps,
  type SearchableSelectFieldProps,
  type MultiSelectFieldProps,
  type CreatableMultiSelectFieldProps,
  // Select Option Types
  type SearchableSelectOption,
  type MultiSelectOption,
  type SearchableSelectProps,
  type CreatableMultiSelectProps,
  // Modal Types
  type ModalProps,
  type GenericEntityModalProps,
  type EntityCrudModalProps,
  // Step/Confirmation Types
  type Step,
  type TwoStepFormProps,
  type StepContentProps,
  type StepNavigationProps,
  type WarningItem,
  type ConfirmationStepsProps,
  type StepIndicatorProps,
  type DangerButtonProps,
  // UI Component Types
  type InputProps,
  type BadgeProps,
  type AlertProps,
  type AlertTitleProps,
  type AlertDescriptionProps,
  // Utilities
  type FormHookReturn,
  type FieldError,
} from '@/types/form.types';
