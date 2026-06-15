import React from 'react';
import { cn } from '@/lib/utils';
import { Input, InputProps } from './input';
import { Label } from './label';

export interface FormInputProps extends InputProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  errorMessage?: string;
  containerClassName?: string;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      label,
      required,
      helperText,
      errorMessage,
      containerClassName,
      error,
      className,
      id,
      ...props
    },
    ref,
  ) => {
    const hasError = !!errorMessage || error;

    return (
      <div className={cn('space-y-2', containerClassName)}>
        {label && (
          <Label htmlFor={id} required={required}>
            {label}
          </Label>
        )}
        <Input ref={ref} id={id} error={hasError} className={className} {...props} />
        {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
        {helperText && !hasError && <p className="text-xs text-muted-foreground">{helperText}</p>}
      </div>
    );
  },
);

FormInput.displayName = 'FormInput';
