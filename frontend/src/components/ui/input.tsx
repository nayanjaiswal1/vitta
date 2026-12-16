import type { ComponentProps } from 'react';
import { Input as KitInput } from '@nayanjaiswal1/kit/ui/input';
import { cn, fieldControlClassName, fieldErrorClassName } from '@/lib/utils';

export interface InputProps extends Omit<ComponentProps<typeof KitInput>, 'size'> {
  inputSize?: 'sm' | 'default' | 'lg';
  error?: boolean;
}

const sizeClasses: Record<NonNullable<InputProps['inputSize']>, string> = {
  sm: 'h-8 px-2.5',
  default: 'h-9 px-3',
  lg: 'h-11 px-4 text-base',
};

export function Input({
  className,
  type = 'text',
  inputSize = 'default',
  error,
  ...props
}: InputProps) {
  return (
    <KitInput
      type={type}
      aria-invalid={error || undefined}
      className={cn(
        fieldControlClassName,
        'py-0',
        sizeClasses[inputSize],
        error && fieldErrorClassName,
        className,
      )}
      {...props}
    />
  );
}
