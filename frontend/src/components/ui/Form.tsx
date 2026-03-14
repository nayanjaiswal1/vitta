import { ReactNode, useState } from 'react';
import {
  useForm,
  UseFormReturn,
  FieldValues,
  DefaultValues,
  Path,
  FieldError,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ZodType } from 'zod';
import { toast } from 'react-hot-toast';

export interface FormField<T extends FieldValues = FieldValues> {
  name: Path<T>;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'date' | 'select' | 'textarea' | 'color';
  placeholder?: string;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

interface FormProps<T extends FieldValues> {
  fields: FormField<T>[];
  onSubmit: (data: T) => void | Promise<void>;
  defaultValues?: DefaultValues<T>;
  schema?: ZodType<T>;
  isLoading?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  onCancel?: () => void;
  renderCustomField?: (field: FormField<T>, form: UseFormReturn<T>) => ReactNode;
}

export default function Form<T extends FieldValues>({
  fields,
  onSubmit,
  defaultValues,
  schema,
  isLoading = false,
  submitLabel = 'Submit',
  cancelLabel = 'Cancel',
  onCancel,
  renderCustomField,
}: FormProps<T>) {
  const form = useForm<T>({
    resolver: schema ? zodResolver(schema) : undefined,
    defaultValues,
    mode: 'onChange',
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    trigger,
  } = form;
  const [showErrors, setShowErrors] = useState(false);

  const handleDisabledClick = async () => {
    // Trigger validation for all fields
    await trigger();
    setShowErrors(true);

    // Show toast with first error
    const errorFields = Object.keys(errors);
    if (errorFields.length > 0) {
      const firstError = errors[errorFields[0] as Path<T>] as FieldError;
      toast.error(firstError?.message || 'Please fix validation errors before submitting');
    }
  };

  const renderField = (field: FormField<T>) => {
    // Allow custom rendering for complex fields
    if (renderCustomField) {
      const custom = renderCustomField(field, form);
      if (custom) return custom;
    }

    const baseClasses =
      'mt-1 block w-full rounded-input border border-border bg-background text-foreground px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50';

    const fieldName = field.name as string;
    const error = errors[field.name] as FieldError | undefined;

    return (
      <div key={fieldName}>
        <label htmlFor={fieldName} className="block text-sm font-medium text-foreground">
          {field.label}
          {field.required && <span className="text-destructive"> *</span>}
        </label>

        {field.type === 'select' ? (
          <select
            {...register(field.name, { required: field.required })}
            id={fieldName}
            disabled={field.disabled}
            className={baseClasses}
          >
            {!field.required && <option value="">Select {field.label}</option>}
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea
            {...register(field.name, { required: field.required })}
            id={fieldName}
            placeholder={field.placeholder}
            disabled={field.disabled}
            rows={4}
            className={baseClasses}
          />
        ) : field.type === 'color' ? (
          <input
            {...register(field.name, { required: field.required })}
            type="color"
            id={fieldName}
            disabled={field.disabled}
            className="mt-1 block h-10 w-full rounded-input border border-border bg-background focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
        ) : (
          <input
            {...register(field.name, {
              required: field.required,
              min: field.min,
              max: field.max,
              valueAsNumber: field.type === 'number',
            })}
            type={field.type}
            id={fieldName}
            placeholder={field.placeholder}
            disabled={field.disabled}
            step={field.step || (field.type === 'number' ? '0.01' : undefined)}
            className={baseClasses}
          />
        )}

        {(error || showErrors) && error && (
          <p className="mt-1 text-sm text-destructive animate-in fade-in slide-in-from-top-1">
            {error.message || `${field.label} is required`}
          </p>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {fields.map(renderField)}

      <div className="flex justify-end gap-3 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-button border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            {cancelLabel}
          </button>
        )}
        {!isValid && !isLoading ? (
          <button
            type="button"
            onClick={handleDisabledClick}
            className="rounded-button bg-primary px-4 py-2 text-sm font-medium text-primary-foreground opacity-50 cursor-not-allowed relative group"
          >
            {submitLabel}
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-popover text-popover-foreground text-xs rounded-button opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-border shadow-sm">
              Please fix validation errors first
            </span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-button bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
