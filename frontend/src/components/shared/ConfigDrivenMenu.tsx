/**
 * ConfigDrivenMenu - Unified, config-driven menu system
 *
 * Flexible dropdown menu component that renders menu items based on configuration.
 * Supports icons, labels, variants, separators, labels, and submenus with async actions.
 *
 * @see MenuConfig, MenuAction, MenuVariant types in @/types/menu.types
 */

import React, { useState, useCallback, ReactNode } from 'react';
import { MoreVertical, MoreHorizontal, Loader2 } from 'lucide-react';
import { Button } from '@/design-system';
import { HStack } from '@/components/ui/Stack';
import { Badge } from '@/design-system';
import { HStack } from '@/components/ui/Stack';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/design-system';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { HStack } from '@/components/ui/Stack';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { HStack } from '@/components/ui/Stack';
import { cn } from '@/lib/utils';
import { HStack } from '@/components/ui/Stack';
import {
  MenuConfig,
  MenuAction,
  MenuVariant,
  MenuItemType,
  isActionMenuItem,
  isSeparatorMenuItem,
  isLabelMenuItem,
  isSubmenuMenuItem,
  MENU_VARIANT_TO_BUTTON_VARIANT,
  ActionMenuItem,
} from '@/types/menu.types';

/**
 * Legacy interface for backward compatibility
 */
export interface MenuActionItem {
  id: string;
  icon: any;
  label: string;
  onClick: () => void;
  className?: string;
  separator?: 'before' | 'after';
}

export interface ConfigDrivenMenuProps {
  config?: MenuConfig;
  label?: string;
  actions?: MenuActionItem[];
  triggerIcon?: 'vertical' | 'horizontal';
  triggerClassName?: string;
  contentClassName?: string;
  align?: 'start' | 'center' | 'end';
  triggerAriaLabel?: string;
  width?: string;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  onBeforeAction?: (item: ActionMenuItem) => void | Promise<void>;
  onAfterAction?: (item: ActionMenuItem) => void | Promise<void>;
  disabled?: boolean;
}

/**
 * ConfigDrivenMenu Component - New API
 *
 * Features:
 * - Type-safe menu configuration via MenuConfig interface
 * - Icon support (Lucide icons or dynamic strings)
 * - Action variants (default, destructive, warning, success, etc.)
 * - Separators, labels, and submenus
 * - Async action handlers with loading states
 * - Confirmation dialogs for destructive actions
 * - Badges and keyboard shortcuts
 * - Pre/post action hooks
 *
 * Usage:
 * ```tsx
 * const menuConfig: MenuConfig = {
 *   id: 'transaction-actions',
 *   items: [
 *     { id: 'edit', label: 'Edit', icon: Edit, onAction: handleEdit },
 *     { type: MenuItemType.SEPARATOR, id: 'sep-1' },
 *     { id: 'delete', label: 'Delete', variant: MenuVariant.DESTRUCTIVE, onAction: handleDelete },
 *   ],
 * };
 *
 * <ConfigDrivenMenu config={menuConfig} />
 * ```
 */
export function ConfigDrivenMenu({
  config,
  label,
  actions,
  triggerIcon = 'vertical',
  triggerClassName,
  contentClassName,
  align = 'end',
  triggerAriaLabel,
  width = 'w-56',
  onOpenChange,
  className = '',
  size = 'md',
  onBeforeAction,
  onAfterAction,
  disabled = false,
}: ConfigDrivenMenuProps) {
  // All hooks must be called unconditionally at the start (React Rules of Hooks)
  const [open, setOpen] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [confirmItem, setConfirmItem] = useState<ActionMenuItem | null>(null);

  const handleAction = useCallback(
    async (item: ActionMenuItem) => {
      if (!config || item.disabled) return;

      try {
        setLoadingId(item.id);

        if (onBeforeAction) {
          await onBeforeAction(item);
        }

        await item.onAction(item);

        if (onAfterAction) {
          await onAfterAction(item);
        }

        if (config.closeOnSelect !== false) {
          setOpen(false);
        }
      } finally {
        setLoadingId(null);
      }
    },
    [onBeforeAction, onAfterAction, config?.closeOnSelect],
  );

  const handleConfirmedAction = useCallback(
    async (item: ActionMenuItem) => {
      if (item.confirmAction) {
        setConfirmItem(item);
      } else {
        await handleAction(item);
      }
    },
    [handleAction],
  );

  // Support both new and legacy API
  const isNewAPI = !!config;
  const isLegacyAPI = !isNewAPI && actions && label;

  // Handle legacy API - delegate to LegacyConfigDrivenMenu
  if (isLegacyAPI) {
    return (
      <LegacyConfigDrivenMenu
        label={label}
        actions={actions}
        triggerIcon={triggerIcon}
        triggerClassName={triggerClassName}
        contentClassName={contentClassName}
        align={align}
        triggerAriaLabel={triggerAriaLabel}
        width={width}
        onOpenChange={onOpenChange}
        className={className}
        size={size}
      />
    );
  }

  if (!config) {
    console.warn('ConfigDrivenMenu: Either config or (label + actions) must be provided');
    return null;
  }

  const renderIcon = (icon?: any) => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <DynamicIcon name={icon} className="h-4 w-4" />;
    }
    return <icon className="h-4 w-4" />;
  };

  const renderMenuItem = (item: MenuAction): ReactNode => {
    if (item.hidden) return null;

    const key = `${config.id}-${item.id}`;

    if (isSeparatorMenuItem(item)) {
      return <DropdownMenuSeparator key={key} />;
    }

    if (isLabelMenuItem(item)) {
      return (
        <DropdownMenuLabel key={key} className={item.className}>
          {item.label}
        </DropdownMenuLabel>
      );
    }

    if (isSubmenuMenuItem(item)) {
      return (
        <DropdownMenuSub key={key}>
          <DropdownMenuSubTrigger
            disabled={item.disabled}
            className={cn('flex items-center gap-2', item.className)}
          >
            {renderIcon(item.icon)}
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {item.items.map((subItem) => renderMenuItem(subItem))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      );
    }

    if (isActionMenuItem(item)) {
      const isLoading = loadingId === item.id;

      return (
        <DropdownMenuItem
          key={key}
          disabled={item.disabled || isLoading}
          onSelect={(e) => {
            e.preventDefault();
            handleConfirmedAction(item);
          }}
          className={cn(
            'flex items-center justify-between gap-2 cursor-pointer',
            item.variant === MenuVariant.DESTRUCTIVE && 'text-destructive',
            item.disabled && 'opacity-50 cursor-not-allowed',
            item.className,
          )}
        >
          <div className={cn("flex items-center gap-2")}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : renderIcon(item.icon)}
            <span>{item.label}</span>
          </div>
          {item.badge && (
            <Badge variant={item.badgeVariant || 'secondary'} className="ml-2">
              {item.badge}
            </Badge>
          )}
          {item.shortcut && (
            <span className="ml-auto text-xs text-muted-foreground">{item.shortcut}</span>
          )}
        </DropdownMenuItem>
      );
    }

    return null;
  };

  const TriggerIcon = triggerIcon === 'vertical' ? MoreVertical : MoreHorizontal;

  const triggerSizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const iconSizeClasses = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  return (
    <>
      <div className={className} onClick={(e) => e.stopPropagation()}>
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild disabled={disabled}>
            <button
              className={cn(
                triggerSizeClasses[size],
                'rounded-lg hover:bg-muted/10 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                triggerClassName,
              )}
              aria-label={triggerAriaLabel || 'Actions menu'}
            >
              <TriggerIcon
                className={cn(iconSizeClasses[size], 'text-muted-foreground')}
                strokeWidth={2}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={align} className={cn('min-w-56', contentClassName, width)}>
            {config.items.map((item) => renderMenuItem(item))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {confirmItem && (
        <ConfirmDialog
          isOpen={!!confirmItem}
          title="Confirm Action"
          description={confirmItem.confirmMessage || 'Are you sure you want to proceed?'}
          confirmLabel="Continue"
          cancelLabel="Cancel"
          isDestructive={confirmItem.variant === MenuVariant.DESTRUCTIVE}
          onConfirm={async () => {
            setConfirmItem(null);
            await handleAction(confirmItem);
          }}
          onCancel={() => setConfirmItem(null)}
        />
      )}
    </>
  );
}

/**
 * Legacy ConfigDrivenMenu - for backward compatibility
 */
function LegacyConfigDrivenMenu({
  label,
  actions,
  triggerIcon = 'vertical',
  triggerClassName,
  contentClassName,
  align = 'end',
  triggerAriaLabel,
  width = 'w-56',
  onOpenChange,
  className = '',
  size = 'md',
}: Omit<ConfigDrivenMenuProps, 'config' | 'onBeforeAction' | 'onAfterAction' | 'disabled'>) {
  const TriggerIcon = triggerIcon === 'vertical' ? MoreVertical : MoreHorizontal;

  const triggerSizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const itemHeightClasses = {
    sm: 'h-8',
    md: 'h-10',
    lg: 'h-12',
  };

  const iconSizeClasses = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <div className={className} onClick={(e) => e.stopPropagation()}>
      <DropdownMenu onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              triggerSizeClasses[size],
              'rounded-lg hover:bg-muted/10 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
              triggerClassName,
            )}
            aria-label={triggerAriaLabel || `${label} menu`}
          >
            <TriggerIcon
              className={cn(iconSizeClasses[size], 'text-muted-foreground')}
              strokeWidth={2}
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} className={cn(width, contentClassName)}>
          {label && (
            <DropdownMenuLabel className="text-[11px] leading-[16px] font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1.5">
              {label}
            </DropdownMenuLabel>
          )}
          {actions.map((action) => (
            <div key={action.id}>
              {action.separator === 'before' && <DropdownMenuSeparator />}
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  action.onClick();
                }}
                className={cn('cursor-pointer', itemHeightClasses[size], action.className)}
              >
                <action.icon
                  className={cn(
                    'mr-3',
                    iconSizeClasses[size],
                    !action.className?.includes('text-error') && 'text-primary-600',
                  )}
                  strokeWidth={2}
                />
                <span className={cn(textSizeClasses[size], 'leading-[20px] font-medium')}>
                  {action.label}
                </span>
              </DropdownMenuItem>
              {action.separator === 'after' && <DropdownMenuSeparator />}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

ConfigDrivenMenu.displayName = 'ConfigDrivenMenu';
