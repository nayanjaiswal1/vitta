/**
 * ActionButtons Component
 * Reusable modal/form action button group
 * Consolidates duplicate button patterns across modals
 */

import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ActionButtonsProps {
    onCancel: () => void;
    onSubmit?: () => void;
    cancelLabel?: string;
    submitLabel?: string;
    loadingLabel?: string;
    isLoading?: boolean;
    isDisabled?: boolean;
    submitType?: 'button' | 'submit';
    variant?: 'horizontal' | 'stacked';
    className?: string;
}

export function ActionButtons({
    onCancel,
    onSubmit,
    cancelLabel = 'Cancel',
    submitLabel = 'Submit',
    loadingLabel,
    isLoading = false,
    isDisabled = false,
    submitType = 'button',
    variant = 'horizontal',
    className,
}: ActionButtonsProps) {
    return (
        <div
            className={cn(
                'flex gap-3 pt-2',
                variant === 'stacked' ? 'flex-col' : '',
                className
            )}
        >
            <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="flex-1"
            >
                {cancelLabel}
            </Button>
            <Button
                type={submitType}
                onClick={onSubmit}
                disabled={isLoading || isDisabled}
                className="flex-1"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {loadingLabel || submitLabel}
                    </>
                ) : (
                    submitLabel
                )}
            </Button>
        </div>
    );
}
