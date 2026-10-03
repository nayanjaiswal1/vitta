import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input, InputProps } from './input';
import { Label } from './label';
import { LoadingSpinner } from './LoadingSpinner';

export interface FormInputProps extends InputProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  errorMessage?: string;
  containerClassName?: string;
  leftIcon?: LucideIcon;
  isLoading?: boolean;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      label,
      required,
      helperText,
      errorMessage,
      containerClassName,
      leftIcon: LeftIcon,
      isLoading,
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
        <div className="relative">
          {LeftIcon && (
            <LeftIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            ref={ref}
            id={id}
            error={hasError}
            className={cn(LeftIcon && 'pl-10', isLoading && 'pr-10', className)}
            {...props}
          />
          {isLoading && (
            <LoadingSpinner size="sm" className="absolute right-3 top-1/2 -translate-y-1/2" />
          )}
        </div>
        {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
        {helperText && !hasError && <p className="text-xs text-muted-foreground">{helperText}</p>}
      </div>
    );
  },
);

FormInput.displayName = 'FormInput';
