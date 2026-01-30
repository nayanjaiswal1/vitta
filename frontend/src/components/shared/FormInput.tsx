/**
 * FormInput Component
 * Reusable form input with icon support
 * Consolidates duplicate input patterns across the codebase
 */

import { forwardRef, InputHTMLAttributes } from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FormInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    label?: string;
    error?: string;
    leftIcon?: LucideIcon;
    rightIcon?: LucideIcon;
    isLoading?: boolean;
    helperText?: string;
    size?: 'sm' | 'md' | 'lg';
    containerClassName?: string;
}

const sizeClasses = {
    sm: 'py-2 text-sm',
    md: 'py-2.5',
    lg: 'py-3 text-lg',
};

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
    (
        {
            label,
            error,
            leftIcon: LeftIcon,
            rightIcon: RightIcon,
            isLoading,
            helperText,
            size = 'md',
            containerClassName,
            className,
            disabled,
            ...props
        },
        ref
    ) => {
        return (
            <div className={containerClassName}>
                {label && (
                    <label className="mb-1.5 block text-sm font-medium text-foreground">
                        {label}
                    </label>
                )}
                <div className="relative">
                    {LeftIcon && (
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <LeftIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                    )}
                    <input
                        ref={ref}
                        disabled={disabled}
                        className={cn(
                            'w-full rounded-lg border border-border bg-background transition-colors',
                            'focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring',
                            error && 'border-destructive focus:border-destructive focus:ring-destructive',
                            disabled && 'cursor-not-allowed bg-muted text-muted-foreground',
                            LeftIcon ? 'pl-10' : 'px-3',
                            (RightIcon || isLoading) ? 'pr-10' : 'pr-3',
                            sizeClasses[size],
                            className
                        )}
                        {...props}
                    />
                    {(RightIcon || isLoading) && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            {isLoading ? (
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            ) : RightIcon ? (
                                <RightIcon className="h-5 w-5 text-muted-foreground" />
                            ) : null}
                        </div>
                    )}
                </div>
                {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
                {helperText && !error && (
                    <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>
                )}
            </div>
        );
    }
);

FormInput.displayName = 'FormInput';
