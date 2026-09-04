import React from 'react';
import { cn } from '@/lib/utils';

type CardVariant = 'default' | 'elevated' | 'outline';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
}

const variantStyles: Record<CardVariant, string> = {
  default: 'border border-border bg-card text-card-foreground shadow-card',
  elevated: 'border border-border bg-card text-card-foreground shadow-md',
  outline: 'border border-border-strong bg-card text-card-foreground',
};

/**
 * Hover/active feedback is gated behind `interactive`. A card that lifts on
 * hover but does nothing when clicked is noise, and every card doing it is
 * the reason the whole page felt like it was breathing.
 */
export const Card = ({
  variant = 'default',
  interactive = false,
  className,
  ...props
}: CardProps) => (
  <div
    className={cn(
      'rounded-card',
      variantStyles[variant],
      interactive &&
        'cursor-pointer transition-colors hover:bg-card-hover hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      className,
    )}
    {...props}
  />
);

export const CardHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 p-5', className)} {...props} />
);

export const CardTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3
    className={cn('text-base font-semibold leading-tight tracking-tight', className)}
    {...props}
  />
);

export const CardDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-sm text-muted-foreground', className)} {...props} />
);

export const CardContent = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('p-5 pt-0', className)} {...props} />
);

export const CardFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center gap-2 p-5 pt-0', className)} {...props} />
);
