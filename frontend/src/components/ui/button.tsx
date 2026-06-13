import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'relative inline-flex items-center justify-center rounded-button font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none overflow-hidden group',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary-hover shadow-button hover:shadow-button-hover active:bg-primary-active active:scale-95',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive-hover shadow-button hover:shadow-button-hover active:bg-destructive-active active:scale-95',
        outline:
          'border-2 border-border-strong text-primary hover:border-primary hover:bg-primary/10 hover:shadow-sm active:scale-95',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary-hover hover:shadow-sm active:bg-secondary-active active:scale-95',
        ghost: 'hover:bg-accent hover:text-accent-foreground active:scale-95',
        link: 'underline-offset-4 hover:underline text-primary hover:opacity-80',
        gradient:
          'bg-gradient-primary text-primary-foreground shadow-button hover:shadow-button-hover active:scale-95 before:absolute before:inset-0 before:bg-foreground/10 before:translate-y-full before:transition-transform before:duration-300 before:pointer-events-none hover:before:translate-y-0',
      },
      size: {
        default: 'h-10 py-2 px-5',
        sm: 'h-9 px-3 text-sm',
        lg: 'h-12 px-8 text-base font-semibold',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
    );
  },
);

Button.displayName = 'Button';
