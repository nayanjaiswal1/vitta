import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { FieldWrapper } from './FieldWrapper';
import { Palette } from 'lucide-react';

interface ColorFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

export function ColorField<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: ColorFieldProps<TFieldValues>) {
  const { register, watch } = form;
  const value = watch(field.name) as unknown as string;

  return (
    <FieldWrapper
      label={field.label}
      error={error}
      required={field.required}
      description={field.description}
    >
      {(control) => (
        <div className="flex gap-3">
          <div className="relative flex-1">
            <input
              {...control}
              {...register(field.name, {
                onChange: (e) => {
                  if (field.onChange) {
                    field.onChange(e.target.value, form);
                  }
                },
              })}
              type="text"
              placeholder={field.placeholder || '#000000'}
              disabled={field.disabled}
              readOnly={field.readonly}
              className={`
              w-full rounded-lg border px-4 py-2.5 pr-10 text-sm transition-all
              ${
                error
                  ? 'border-destructive bg-destructive/10 focus:border-destructive focus:ring-destructive'
                  : 'border-border bg-background focus:border-primary/20 focus:ring-primary'
              }
              ${field.disabled || field.readonly ? 'cursor-not-allowed bg-muted/10 text-muted-foreground' : ''}
              focus:outline-none focus:ring-2 focus:ring-opacity-50
            `}
            />
            <Palette className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
          <div className="relative">
            <input
              type="color"
              aria-label={`${field.label} picker`}
              value={value || '#000000'}
              onChange={(e) => {
                form.setValue(field.name, e.target.value as any, { shouldValidate: true });
                if (field.onChange) {
                  field.onChange(e.target.value, form);
                }
              }}
              disabled={field.disabled}
              className="h-full w-16 cursor-pointer rounded-lg border-2 border-border transition-all hover:border-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>
      )}
    </FieldWrapper>
  );
}
