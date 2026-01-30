/**
 * UserRow Component
 * Reusable component for displaying user information in lists/dropdowns
 * Consolidates duplicate patterns from AddMemberModal and UserSearchDropdown
 */

import { Check, User, Users, Mail, UserPlus, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

// Avatar component for user display
export interface UserAvatarProps {
    photo?: string | null;
    firstName?: string;
    variant?: 'default' | 'connection' | 'muted';
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
};

const iconSizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
};

const variantClasses = {
    default: 'bg-muted text-muted-foreground',
    connection: 'bg-success/10 text-success',
    muted: 'bg-muted/50 text-muted-foreground',
};

export function UserAvatar({
    photo,
    firstName,
    variant = 'default',
    size = 'md',
    className,
}: UserAvatarProps) {
    if (photo) {
        return (
            <img
                src={photo}
                alt={firstName || 'User'}
                className={cn('rounded-full object-cover', sizeClasses[size], className)}
            />
        );
    }

    const IconComponent = variant === 'connection' ? Users : User;

    return (
        <div
            className={cn(
                'flex items-center justify-center rounded-full',
                sizeClasses[size],
                variantClasses[variant],
                className
            )}
        >
            <IconComponent className={iconSizeClasses[size]} />
        </div>
    );
}

// Selection indicator
interface SelectionIndicatorProps {
    isSelected: boolean;
    size?: 'sm' | 'md';
}

function SelectionIndicator({ isSelected, size = 'md' }: SelectionIndicatorProps) {
    const sizeClass = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
    const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

    if (isSelected) {
        return (
            <div className={cn('flex items-center justify-center rounded-full bg-primary text-primary-foreground', sizeClass)}>
                <Check className={iconSize} />
            </div>
        );
    }

    return <div className={cn('rounded-full border-2 border-border', sizeClass)} />;
}

// Status badge for user search results
export type UserStatus = 'EXISTING_FRIEND' | 'USER_EXISTS_NOT_FRIEND' | 'USER_INACTIVE' | 'USER_NOT_FOUND_INVITED';

interface StatusBadgeProps {
    status: UserStatus;
}

function StatusBadge({ status }: StatusBadgeProps) {
    switch (status) {
        case 'EXISTING_FRIEND':
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                    <Check className="h-3 w-3" />
                    Friend
                </span>
            );
        case 'USER_EXISTS_NOT_FRIEND':
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
                    <UserPlus className="h-3 w-3" />
                    Send Request
                </span>
            );
        case 'USER_INACTIVE':
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <AlertCircle className="h-3 w-3" />
                    Inactive
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    <Mail className="h-3 w-3" />
                    Invite
                </span>
            );
    }
}

// Main UserRow component
export interface UserRowProps {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string | null;
    isSelected?: boolean;
    isDisabled?: boolean;
    disabledReason?: string;
    status?: UserStatus;
    showStatus?: boolean;
    showSelection?: boolean;
    iconVariant?: 'default' | 'connection';
    sharedHistory?: {
        totalExpenses: number;
        totalAmount: number;
    };
    onClick?: () => void;
    className?: string;
}

export function UserRow({
    id,
    firstName,
    lastName,
    email,
    photo,
    isSelected = false,
    isDisabled = false,
    disabledReason,
    status,
    showStatus = false,
    showSelection = true,
    iconVariant = 'default',
    sharedHistory,
    onClick,
    className,
}: UserRowProps) {
    return (
        <button
            key={id}
            type="button"
            onClick={() => !isDisabled && onClick?.()}
            disabled={isDisabled}
            className={cn(
                'flex w-full items-center gap-3 p-3 text-left transition-colors',
                isDisabled
                    ? 'cursor-not-allowed bg-muted opacity-60'
                    : isSelected
                        ? 'bg-primary/5'
                        : 'hover:bg-accent/50',
                className
            )}
        >
            {/* Avatar */}
            <UserAvatar
                photo={photo}
                firstName={firstName}
                variant={iconVariant}
            />

            {/* Info */}
            <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-foreground">
                    {firstName} {lastName}
                </p>
                <p className="truncate text-sm text-muted-foreground">{email}</p>
                {sharedHistory && sharedHistory.totalExpenses > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                        {sharedHistory.totalExpenses} shared expenses (${sharedHistory.totalAmount.toFixed(2)})
                    </p>
                )}
            </div>

            {/* Status or Selection indicator */}
            {isDisabled && disabledReason ? (
                <span className="text-xs text-muted-foreground">{disabledReason}</span>
            ) : showStatus && status ? (
                <StatusBadge status={status} />
            ) : showSelection ? (
                <SelectionIndicator isSelected={isSelected} />
            ) : null}
        </button>
    );
}
