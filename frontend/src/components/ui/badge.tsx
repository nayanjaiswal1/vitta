import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover border-transparent',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary-hover border-transparent',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive-hover border-transparent',
        outline: 'text-foreground border-border hover:bg-accent',
        success: 'bg-success text-success-foreground hover:bg-success-hover border-transparent',
        warning: 'bg-warning text-warning-foreground hover:bg-warning-hover border-transparent',
        error: 'bg-error text-error-foreground hover:bg-error-hover border-transparent',
        info: 'bg-primary/10 text-primary hover:bg-primary/20 border-transparent',
        ghost: 'hover:bg-accent border-transparent',
        muted: 'bg-muted text-muted-foreground border-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export const Badge = ({ className, variant, ...props }: BadgeProps) => {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
};
