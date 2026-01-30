/**
 * Label Component
 *
 * Form label component using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { forwardRef, LabelHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Label variants
 */
const labelVariants = cva(
  [
    'block font-medium leading-none',
    'peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  ],
  {
    variants: {
      size: {
        sm: 'text-xs',
        default: 'text-sm',
        lg: 'text-base',
      },
      required: {
        true: 'after:content-["*"] after:ml-0.5 after:text-destructive',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  }
);

export interface LabelProps
  extends LabelHTMLAttributes<HTMLLabelElement>,
    VariantProps<typeof labelVariants> {}

/**
 * Label component
 *
 * @example
 * <Label htmlFor="email">Email</Label>
 * <Label required>Password</Label>
 */
export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, size, required, ...props }, ref) => {
    return (
      <label
        className={cn(labelVariants({ size, required, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);

Label.displayName = 'Label';
