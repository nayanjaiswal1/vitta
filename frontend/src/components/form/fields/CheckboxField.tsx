import { useId } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { Check } from 'lucide-react';

interface CheckboxFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

export function CheckboxField<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: CheckboxFieldProps<TFieldValues>) {
  const id = useId();
  const { register } = form;

  return (
    <div className="flex items-start gap-3">
      <div className="relative flex h-5 items-center">
        <input
          {...register(field.name, {
            onChange: (e) => {
              if (field.onChange) {
                field.onChange(e.target.checked, form);
              }
            },
          })}
          id={id}
          type="checkbox"
          disabled={field.disabled}
          className="peer h-5 w-5 cursor-pointer appearance-none rounded border-2 border-border bg-input transition-all checked:border-primary checked:bg-primary hover:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-muted/10"
        />
        <Check className="pointer-events-none absolute left-0.5 h-4 w-4 text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100" />
      </div>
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
    </div>
  );
}
