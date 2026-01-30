/**
 * Input Component
 *
 * Form input component using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { forwardRef, InputHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Input variants
 */
const inputVariants = cva(
  [
    'flex w-full rounded-input',
    'bg-input-background text-input-foreground',
    'border border-input-border',
    'px-3 py-2',
    'text-sm',
    'transition-colors',
    'file:border-0 file:bg-transparent file:text-sm file:font-medium',
    'placeholder:text-muted-foreground',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        default: '',
        error: 'border-input-error focus-visible:ring-input-error',
      },
      inputSize: {
        sm: 'h-8 text-xs px-2',
        default: 'h-10',
        lg: 'h-12 text-base px-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      inputSize: 'default',
    },
  }
);

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  error?: boolean;
}

/**
 * Input component
 *
 * @example
 * <Input type="email" placeholder="Email" />
 * <Input variant="error" />
 * <Input inputSize="lg" />
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, variant, inputSize, error, ...props }, ref) => {
    return (
      <input
        className={cn(
          inputVariants({
            variant: error ? 'error' : variant,
            inputSize,
            className,
          })
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
