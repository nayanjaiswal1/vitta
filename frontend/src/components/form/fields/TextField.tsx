import { useState } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '../../../lib/form/types';
import { FieldWrapper } from './FieldWrapper';
import { Eye, EyeOff } from 'lucide-react';

interface TextFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

export function TextField<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: TextFieldProps<TFieldValues>) {
  const { register } = form;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = field.type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : field.type;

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
          type={inputType}
          placeholder={field.placeholder}
          disabled={field.disabled}
          readOnly={field.readonly}
          min={field.min}
          max={field.max}
          step={field.step}
          className={`
            w-full rounded-md border bg-transparent px-3 py-2 text-sm transition-colors
            ${error
              ? 'border-destructive text-destructive placeholder:text-destructive/60 focus:border-destructive focus:ring-1 focus:ring-destructive'
              : 'border-border text-foreground placeholder:text-muted-foreground hover:border-primary/50 focus:border-primary focus:ring-1 focus:ring-primary'
            }
            ${field.disabled || field.readonly ? 'cursor-not-allowed opacity-50' : ''}
            ${isPassword ? 'pr-10' : ''}
            focus:outline-none
            disabled:cursor-not-allowed
            ${field.className || ''}
          `}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
    </FieldWrapper>
  );
}
