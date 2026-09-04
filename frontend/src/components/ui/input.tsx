import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: 'sm' | 'default' | 'lg';
  error?: boolean;
}

// Heights match Button exactly (32 / 36 / 44) so controls align in a row.
const sizeClasses: Record<NonNullable<InputProps['inputSize']>, string> = {
  sm: 'h-8 px-2.5',
  default: 'h-9 px-3',
  lg: 'h-11 px-4 text-base',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', inputSize = 'default', error, ...props }, ref) => {
    return (
      <input
        type={type}
        aria-invalid={error || undefined}
        className={cn(
          'flex w-full rounded-input border border-input-border bg-input-background text-sm text-input-foreground transition-colors',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium',
          'placeholder:text-muted-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:cursor-not-allowed disabled:bg-input-disabled disabled:opacity-60',
          sizeClasses[inputSize],
          error && 'border-input-error focus-visible:ring-input-error',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);

Input.displayName = 'Input';
