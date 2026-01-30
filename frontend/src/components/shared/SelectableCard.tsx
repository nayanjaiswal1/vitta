/**
 * SelectableCard Component
 * Reusable selectable option card for forms
 * Consolidates duplicate patterns from QuickExpenseModal and similar components
 */

import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

export interface SelectableCardProps {
    isSelected: boolean;
    onClick: () => void;
    title: string;
    description?: string;
    icon?: LucideIcon;
    disabled?: boolean;
    className?: string;
    children?: React.ReactNode;
}

export function SelectableCard({
    isSelected,
    onClick,
    title,
    description,
    icon: Icon,
    disabled = false,
    className,
    children,
}: SelectableCardProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'w-full rounded-lg border p-3 text-left transition-colors',
                isSelected
                    ? 'border-primary bg-primary/5 text-foreground'
                    : 'border-border bg-card text-foreground hover:bg-accent/50',
                disabled && 'cursor-not-allowed opacity-50',
                className
            )}
        >
            {children ? (
                children
            ) : (
                <div className="flex items-center gap-2">
                    {Icon && <Icon className="h-4 w-4" />}
                    <div className="flex-1">
                        <div className="font-medium">{title}</div>
                        {description && (
                            <div className="text-sm text-muted-foreground">{description}</div>
                        )}
                    </div>
                </div>
            )}
        </button>
    );
}
