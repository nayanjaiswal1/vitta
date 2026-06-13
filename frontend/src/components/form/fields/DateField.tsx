import { memo } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '../../../lib/form/types';
import { FieldWrapper } from './FieldWrapper';
import { Calendar } from 'lucide-react';

interface DateFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

function DateFieldComponent<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: DateFieldProps<TFieldValues>) {
  const { register } = form;

  return (
    <FieldWrapper
      label={field.label}
      error={error}
      required={field.required}
      description={field.description}
    >
      <div className="relative">
        <input
          {...register(field.name, {
            onChange: (e) => {
              if (field.onChange) {
                field.onChange(e.target.value, form);
              }
            },
          })}
          type={field.type}
          disabled={field.disabled}
          readOnly={field.readonly}
          min={field.min}
          max={field.max}
          className={`
            w-full rounded-lg border px-4 py-2.5 pr-10 text-sm transition-all
            ${
              error
                ? 'border-destructive/30 bg-destructive/10 focus:border-destructive focus:ring-destructive'
                : 'border-border bg-input focus:border-primary/20 focus:ring-primary'
            }
            ${field.disabled || field.readonly ? 'cursor-not-allowed bg-muted/10 text-muted-foreground' : ''}
            focus:outline-none focus:ring-2 focus:ring-opacity-50
            ${field.className || ''}
          `}
        />
        <Calendar className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </FieldWrapper>
  );
}

export const DateField = memo(DateFieldComponent) as typeof DateFieldComponent;
