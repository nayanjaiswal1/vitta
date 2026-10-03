import { memo } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { FieldWrapper } from './FieldWrapper';
import { selectClassName } from '@/design-system';
import { cn } from '@/lib/utils';

interface SelectFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

function SelectFieldComponent<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: SelectFieldProps<TFieldValues>) {
  const { register } = form;

  return (
    <FieldWrapper
      label={field.label}
      error={error}
      required={field.required}
      description={field.description}
    >
      <select
        {...register(field.name, {
          onChange: (e) => {
            if (field.onChange) {
              field.onChange(e.target.value, form);
            }
          },
        })}
        disabled={field.disabled}
        className={selectClassName({
          size: 'field',
          error: !!error,
          className: cn('w-full', field.className),
        })}
      >
        <option value="" className="bg-input-background text-input-foreground">
          {field.placeholder || `Select ${field.label}`}
        </option>
        {field.options?.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-input-background text-input-foreground"
          >
            {option.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

export const SelectField = memo(SelectFieldComponent) as typeof SelectFieldComponent;
