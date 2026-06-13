/**
 * BudgetActionsDropdown - Config-driven dropdown menu for budget actions
 * Renders budget actions from configuration
 */

import { memo } from 'react';
import { MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/design-system/DropdownMenu';
import { DEFAULT_BUDGET_MENU, type BudgetMenuConfig } from '../config/budget-actions.config';

interface Budget {
  id: string;
  name: string;
  [key: string]: any;
}

interface BudgetActionsDropdownProps {
  budget: Budget;
  menuConfig?: BudgetMenuConfig;
  onEdit: (budget: Budget) => void;
  onDelete: (budgetId: string) => void;
  onDuplicate?: (budget: Budget) => void;
  onViewDetails?: (budget: Budget) => void;
  className?: string;
}

/**
 * Map action IDs to handler functions
 */
const getActionHandler = (
  actionId: string,
  {
    budget,
    onEdit,
    onDelete,
    onDuplicate,
    onViewDetails,
  }: Omit<BudgetActionsDropdownProps, 'menuConfig' | 'className'>,
) => {
  const handlers: Record<string, () => void> = {
    edit: () => onEdit(budget),
    delete: () => onDelete(budget.id),
    duplicate: () => onDuplicate?.(budget),
    'view-details': () => onViewDetails?.(budget),
  };
  return handlers[actionId];
};

export const BudgetActionsDropdown = memo<BudgetActionsDropdownProps>(
  ({
    budget,
    menuConfig = DEFAULT_BUDGET_MENU,
    onEdit,
    onDelete,
    onDuplicate,
    onViewDetails,
    className = '',
  }) => {
    const handleMenuItemClick = (e: React.MouseEvent, actionId: string) => {
      e.stopPropagation();
      const handler = getActionHandler(actionId, {
        budget,
        onEdit,
        onDelete,
        onDuplicate,
        onViewDetails,
      });
      handler?.();
    };

    // Filter actions - only render if handler exists
    const visibleActions = menuConfig.actions.filter((action) => {
      if (action.id === 'separator') return true;
      if (action.id === 'edit') return true;
      if (action.id === 'delete') return true;
      if (action.id === 'duplicate') return !!onDuplicate;
      if (action.id === 'view-details') return !!onViewDetails;
      return false;
    });

    // Find separator position
    const hasSeparator = visibleActions.some((a) => a.id === 'separator');
    const destructiveActionIndex = visibleActions.findIndex((a) => a.variant === 'destructive');

    return (
      <div className={className} onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground hover:bg-muted/10 transition-colors"
              aria-label={`Actions for ${budget.name}`}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {visibleActions.length > 0 && (
              <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1.5">
                Actions
              </DropdownMenuLabel>
            )}
            {visibleActions.map((action, index) => {
              // Render separator before destructive actions if not already separated
              if (!hasSeparator && destructiveActionIndex === index && index > 0) {
                return (
                  <div key={`separator-${index}`}>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      key={action.id}
                      onClick={(e) => handleMenuItemClick(e, action.id)}
                      disabled={
                        !getActionHandler(action.id, {
                          budget,
                          onEdit,
                          onDelete,
                          onDuplicate,
                          onViewDetails,
                        })
                      }
                      className={`cursor-pointer h-10 ${action.variant === 'destructive' ? 'text-destructive focus:text-destructive focus:bg-destructive/10' : ''}`}
                    >
                      <action.icon className="mr-3 h-4 w-4" />
                      <span className="text-sm font-medium">{action.label}</span>
                    </DropdownMenuItem>
                  </div>
                );
              }

              // Skip separator items
              if (action.id === 'separator') {
                return <DropdownMenuSeparator key={action.id} />;
              }

              return (
                <DropdownMenuItem
                  key={action.id}
                  onClick={(e) => handleMenuItemClick(e, action.id)}
                  disabled={
                    !getActionHandler(action.id, {
                      budget,
                      onEdit,
                      onDelete,
                      onDuplicate,
                      onViewDetails,
                    })
                  }
                  className={`cursor-pointer h-10 ${action.variant === 'destructive' ? 'text-destructive focus:text-destructive focus:bg-destructive/10' : ''}`}
                >
                  <action.icon className="mr-3 h-4 w-4" />
                  <span className="text-sm font-medium">{action.label}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  },
);

BudgetActionsDropdown.displayName = 'BudgetActionsDropdown';
