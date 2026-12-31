import { useId } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';

interface SwitchFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

export function SwitchField<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: SwitchFieldProps<TFieldValues>) {
  const id = useId();
  const { register, watch } = form;
  const value = watch(field.name) as boolean;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1">
        <label htmlFor={id} className="block text-sm font-medium text-muted-foreground">
          {field.label}
          {field.required && <span className="ml-1 text-destructive">*</span>}
        </label>
        {field.description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{field.description}</p>
        )}
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={!!value}
        disabled={field.disabled}
        onClick={() => {
          const newValue = !value;
          form.setValue(field.name, newValue as any, { shouldValidate: true });
          if (field.onChange) {
            field.onChange(newValue, form);
          }
        }}
        className={`
          relative inline-flex h-6 w-11 items-center rounded-full transition-colors
          ${value ? 'bg-primary' : 'bg-border-strong'}
          ${field.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
          focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
        `}
      >
        <span
          className={`
            inline-block h-4 w-4 transform rounded-full bg-background transition-transform
            ${value ? 'translate-x-6' : 'translate-x-1'}
          `}
        />
      </button>
      <input {...register(field.name)} type="checkbox" className="hidden" />
    </div>
  );
}
