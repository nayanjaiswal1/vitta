/**
 * Textarea Component
 *
 * Form textarea component using design system tokens.
 * NO conditional styling, NO hardcoded values.
 */

import { forwardRef, TextareaHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Textarea variants
 */
const textareaVariants = cva(
  [
    'flex w-full rounded-input',
    'bg-input-background text-input-foreground',
    'border border-input-border',
    'px-3 py-2',
    'text-sm',
    'transition-colors',
    'placeholder:text-muted-foreground',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'resize-none',
  ],
  {
    variants: {
      variant: {
        default: '',
        error: 'border-input-error focus-visible:ring-input-error',
      },
      resize: {
        none: 'resize-none',
        vertical: 'resize-y',
        horizontal: 'resize-x',
        both: 'resize',
      },
    },
    defaultVariants: {
      variant: 'default',
      resize: 'vertical',
    },
  }
);

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  error?: boolean;
}

/**
 * Textarea component
 *
 * @example
 * <Textarea placeholder="Enter description..." rows={4} />
 * <Textarea variant="error" />
 * <Textarea resize="both" />
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, variant, resize, error, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          textareaVariants({
            variant: error ? 'error' : variant,
            resize,
            className,
          })
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
