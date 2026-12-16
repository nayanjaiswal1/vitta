import type { ComponentProps } from 'react';
import { Label as KitLabel } from '@nayanjaiswal1/kit/ui/label';
import { cn } from '@/lib/utils';

export type LabelProps = ComponentProps<typeof KitLabel> & {
  required?: boolean;
};

export function Label({ className, required, ...props }: LabelProps) {
  return (
    <KitLabel
      className={cn(
        'text-foreground',
        required && "after:content-['*'] after:ml-0.5 after:text-destructive",
        className,
      )}
      {...props}
    />
  );
}
