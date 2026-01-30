/**
 * Badge Component
 *
 * Status badge using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Badge variants
 */
const badgeVariants = cva(
  [
    'inline-flex items-center gap-1',
    'rounded-badge',
    'border',
    'px-2.5 py-0.5',
    'text-xs font-medium',
    'transition-colors',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-primary/10 text-primary border-primary/20',
        ],
        secondary: [
          'bg-secondary text-secondary-foreground border-border',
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
        error: [
          'bg-error/10 text-error border-error/20',
        ],
        info: [
          'bg-info/10 text-info border-info/20',
        ],
        muted: [
          'bg-muted text-muted-foreground border-border',
        ],
        outline: [
          'border-border text-foreground',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

/**
 * Badge component
 *
 * @example
 * <Badge variant="success">Active</Badge>
 * <Badge variant="destructive">Deleted</Badge>
 * <Badge variant="warning">Pending</Badge>
 */
export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
