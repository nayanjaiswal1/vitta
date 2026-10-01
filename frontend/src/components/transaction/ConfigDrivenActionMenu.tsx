/**
 * Config-Driven Transaction Action Menu
 *
 * Reusable component that renders transaction actions based on configuration.
 * Supports both icon-only and labeled button variants.
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import type {
  TransactionAction,
  TransactionActionHandler,
} from '@/config/transaction-actions.config';

interface ConfigDrivenActionMenuProps {
  actions: TransactionAction[];
  transaction: any;
  onAction: TransactionActionHandler;
  variant?: 'icon' | 'button' | 'inline';
  size?: 'sm' | 'md' | 'lg' | 'default';
  layout?: 'horizontal' | 'vertical';
  isLoading?: boolean;
  className?: string;
}

/**
 * Converts action variant to button variant
 */
function mapActionVariantToButton(variant?: string): any {
  const variantMap: Record<string, any> = {
    default: 'default',
    destructive: 'ghost',
    secondary: 'ghost',
    ghost: 'ghost',
    outline: 'outline',
  };
  return variantMap[variant || 'default'] || 'ghost';
}

/**
 * Gets color classes based on action variant
 */
function getActionColorClasses(variant?: string): string {
  const colorMap: Record<string, string> = {
    // Filled primary button: keep its own foreground (text-primary here made the label invisible).
    default: '',
    destructive: 'text-destructive hover:bg-destructive/10',
    secondary: 'text-muted-foreground hover:bg-muted',
    ghost: 'text-foreground hover:bg-muted/50',
  };
  return colorMap[variant || 'default'] || 'text-foreground hover:bg-muted/50';
}

/**
 * Config-driven action menu component
 */
export const ConfigDrivenActionMenu: React.FC<ConfigDrivenActionMenuProps> = ({
  actions,
  transaction,
  onAction,
  variant = 'icon',
  size = 'sm',
  layout = 'horizontal',
  isLoading = false,
  className,
}) => {
  if (actions.length === 0) {
    return null;
  }

  const containerClass =
    layout === 'vertical' ? 'flex flex-col gap-2' : 'flex flex-wrap gap-2 items-center justify-end';

  return (
    <div className={className ?? containerClass}>
      {actions.map((action) => {
        const Icon = action.icon;
        const buttonVariant = mapActionVariantToButton(action.variant);
        const colorClasses = getActionColorClasses(action.variant);

        // Map component size to Button size (Button has no 'md' — use 'default')
        const buttonSize = size === 'md' ? 'default' : (size as 'sm' | 'lg' | 'default');

        return (
          <Button
            key={action.id}
            onClick={() => onAction(action.id as string, transaction)}
            disabled={isLoading || action.disabled}
            variant={buttonVariant}
            size={buttonSize}
            title={action.tooltip || action.label}
            className={
              variant === 'icon'
                ? `${colorClasses} size-[28px] p-0`
                : variant === 'button'
                  ? `${colorClasses}`
                  : `${colorClasses} text-xs`
            }
          >
            <Icon className="h-4 w-4" />
            {(action.showLabel || variant === 'button' || variant === 'inline') && (
              <span className="ml-1">{action.label}</span>
            )}
          </Button>
        );
      })}
    </div>
  );
};
