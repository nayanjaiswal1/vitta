import { useState, memo } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { FieldWrapper } from './FieldWrapper';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/design-system';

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
      {(control) => (
        <div className="relative">
          <input
            {...control}
            {...register(field.name, {
              // Inputs give strings; a number field must hand the schema a number, or nothing when blank.
              ...(field.type === 'number' && {
                setValueAs: (v: unknown) => (v === '' || v == null ? undefined : Number(v)),
              }),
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
            w-full h-11 rounded-lg border bg-background px-4 py-2.5 text-sm transition-all duration-200
            ${
              error
                ? 'border-destructive text-destructive placeholder:text-destructive/50 focus:border-destructive focus:ring-2 focus:ring-destructive/20'
                : 'border-input text-foreground placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/20'
            }
            ${field.disabled || field.readonly ? 'cursor-not-allowed opacity-50 bg-muted/30' : ''}
            ${isPassword ? 'pr-11' : ''}
            focus:outline-none
            disabled:cursor-not-allowed
            ${field.className || ''}
          `}
          />
          {isPassword && (
            <Button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              variant="ghost"
              size="icon"
              className="absolute right-2.5 top-1/2 -translate-y-1/2"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          )}
        </div>
      )}
    </FieldWrapper>
  );
}

// Memoized to prevent unnecessary re-renders when parent form re-renders
export const TextField = memo(TextFieldComponent) as typeof TextFieldComponent;
