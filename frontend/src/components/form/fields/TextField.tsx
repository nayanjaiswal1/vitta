import { useState, memo } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '../../../lib/form/types';
import { FieldWrapper } from './FieldWrapper';
import { Eye, EyeOff } from 'lucide-react';

interface TextFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

function TextFieldComponent<TFieldValues extends FieldValues>({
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
            w-full h-11 rounded-lg border bg-background/50 px-4 py-2.5 text-sm transition-all duration-200
            ${
              error
                ? 'border-destructive text-destructive placeholder:text-destructive/50 focus:border-destructive focus:ring-2 focus:ring-destructive/20'
                : 'border-input text-foreground placeholder:text-muted-foreground/70 hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/20'
            }
            ${field.disabled || field.readonly ? 'cursor-not-allowed opacity-50 bg-muted/30' : ''}
            ${isPassword ? 'pr-11' : ''}
            focus:outline-none
            disabled:cursor-not-allowed
            ${field.className || ''}
          `}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </FieldWrapper>
  );
}

// Memoized to prevent unnecessary re-renders when parent form re-renders
export const TextField = memo(TextFieldComponent) as typeof TextFieldComponent;
