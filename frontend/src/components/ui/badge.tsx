import type { ComponentProps } from 'react';
import { Badge as KitBadge } from '@nayanjaiswal1/kit/ui/badge';
import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'muted'
  | 'success'
  | 'warning'
  | 'info'
  | 'error'
  | 'destructive';

export interface BadgeProps extends Omit<ComponentProps<typeof KitBadge>, 'variant'> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: '',
  secondary: '',
  outline: '',
  muted: 'border-transparent bg-muted text-muted-foreground',
  success: 'border-success/25 bg-success/10 text-success',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  info: 'border-info/25 bg-info/10 text-info',
  error: 'border-error/25 bg-error/10 text-error',
  destructive: 'border-destructive/25 bg-destructive/10 text-destructive',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const kitVariant = variant === 'default' || variant === 'secondary' ? variant : 'outline';
  return (
    <KitBadge variant={kitVariant} className={cn(variantClasses[variant], className)} {...props} />
  );
}
