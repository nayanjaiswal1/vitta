/**
 * Alert Component
 *
 * Alert/notification component using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Alert variants
 */
const alertVariants = cva(
  [
    'relative w-full rounded-lg border p-4',
    'transition-colors',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-card text-card-foreground border-border',
        ],
        destructive: [
          'bg-destructive/10 text-destructive border-destructive/20',
        ],
        success: [
          'bg-success/10 text-success border-success/20',
        ],
        warning: [
          'bg-warning/10 text-warning border-warning/20',
        ],
        info: [
          'bg-info/10 text-info border-info/20',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

/**
 * Alert component
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="alert"
        className={cn(alertVariants({ variant, className }))}
        {...props}
      />
    );
  }
);
Alert.displayName = 'Alert';

/**
 * AlertTitle component
 */
export const AlertTitle = forwardRef<
  HTMLHeadingElement,
  HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => {
  return (
    <h5
      ref={ref}
      className={cn('mb-1 font-medium leading-none tracking-tight', className)}
      {...props}
    />
  );
});
AlertTitle.displayName = 'AlertTitle';

/**
 * AlertDescription component
 */
export const AlertDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('text-sm [&_p]:leading-relaxed', className)}
      {...props}
    />
  );
});
AlertDescription.displayName = 'AlertDescription';
