import type { ComponentProps, HTMLAttributes } from 'react';
import { Card as KitCard } from '@nayanjaiswal1/kit/ui/card';
import { cn } from '@/lib/utils';

type CardVariant = 'default' | 'elevated' | 'outline';

export interface CardProps extends ComponentProps<typeof KitCard> {
  variant?: CardVariant;
  interactive?: boolean;
}

const variantStyles: Record<CardVariant, string> = {
  default: '',
  elevated: 'shadow-md',
  outline: 'border-border-strong shadow-none',
};

export function Card({ variant = 'default', interactive = false, className, ...props }: CardProps) {
  return (
    <KitCard
      className={cn(
        'rounded-card p-0',
        variantStyles[variant],
        interactive &&
          'cursor-pointer transition-colors hover:border-border-strong hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className,
      )}
      {...props}
    />
  );
}

export const CardHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 p-5', className)} {...props} />
);

export const CardTitle = ({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h3
    className={cn('text-base font-semibold leading-tight tracking-tight', className)}
    {...props}
  />
);

export const CardDescription = ({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-sm text-muted-foreground', className)} {...props} />
);

export const CardContent = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('p-5 pt-0', className)} {...props} />
);

export const CardFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center gap-2 p-5 pt-0', className)} {...props} />
);
