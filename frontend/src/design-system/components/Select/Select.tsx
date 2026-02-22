/**
 * Select Component
 *
 * Form select component using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { forwardRef, SelectHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Select variants
 */
const selectVariants = cva(
  [
    'flex w-full rounded-input',
    'bg-input-background text-input-foreground',
    'border border-input-border',
    'px-3 py-2',
    'text-sm',
    'transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        default: '',
        error: 'border-input-error focus-visible:ring-input-error',
      },
      selectSize: {
        sm: 'h-8 text-xs px-2',
        default: 'h-10',
        lg: 'h-12 text-base px-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      selectSize: 'default',
    },
  },
);

export interface SelectProps
  extends
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>,
    VariantProps<typeof selectVariants> {
  error?: boolean;
}

/**
 * Select component
 *
 * @example
 * <Select>
 *   <option value="1">Option 1</option>
 *   <option value="2">Option 2</option>
 * </Select>
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, variant, selectSize, error, children, ...props }, ref) => {
    return (
      <select
        className={cn(
          selectVariants({
            variant: error ? 'error' : variant,
            selectSize,
            className,
          }),
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  },
);

Select.displayName = 'Select';
