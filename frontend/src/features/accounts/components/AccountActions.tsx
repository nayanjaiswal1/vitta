/**
 * AccountActions - WCAG AAA compliant action buttons
 * Refactored to use config-driven dropdown menu
 */

import { memo } from 'react';
import { Edit2, Trash2, RefreshCcw } from 'lucide-react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
import { Button } from '@/components/ui/button';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';

interface AccountActionsProps {
  account: AccountWithStatus;
  actions: AccountActionsType;
  /** Whether to show as inline buttons or dropdown menu */
  variant?: 'inline' | 'dropdown';
  className?: string;
}

/**
 * Enterprise action buttons with design system
 *
 * Design system:
 * - Touch targets: 40×40px (AAA: 44×44px for primary actions)
 * - Border radius: 8px (lg)
 * - Transition: 150ms colors
 * - Focus: 2px ring with 2px offset
 * - Icons: 16px with 2px stroke
 * - Spacing: 8px gap between buttons
 *
 * Accessibility:
 * - Keyboard navigable
 * - ARIA labels
 * - Visual focus indicators
 * - Destructive actions separated
 */
export const AccountActions = memo<AccountActionsProps>(
  ({ account, actions, variant = 'dropdown', className = '' }) => {
    const menuActions: MenuActionItem[] = [
      {
        id: 'reconcile',
        icon: RefreshCcw,
        label: 'Reconcile Account',
        onClick: () => {
          actions.onReconcile(account);
        },
      },
      {
        id: 'edit',
        icon: Edit2,
        label: 'Edit Details',
        onClick: () => {
          actions.onEdit(account);
        },
      },
      {
        id: 'delete',
        icon: Trash2,
        label: 'Delete Account',
        onClick: () => {
          actions.onDelete(account.id, account.name);
        },
        className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
        separator: 'before',
      },
    ];

    if (variant === 'dropdown') {
      return (
        <ConfigDrivenMenu
          label="Actions"
          actions={menuActions}
          triggerAriaLabel={`Actions for ${account.name}`}
          className={className}
          size="sm"
        />
      );
    }

    // Inline variant (desktop tables)
    return (
      <div
        className={`flex items-center justify-end gap-2 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={() => actions.onReconcile(account)}
          className="text-primary hover:bg-primary/10"
          aria-label={`Reconcile ${account.name}`}
          title="Reconcile"
        >
          <RefreshCcw className="h-4 w-4" strokeWidth={2} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => actions.onEdit(account)}
          className="text-foreground"
          aria-label={`Edit ${account.name}`}
          title="Edit"
        >
          <Edit2 className="h-4 w-4" strokeWidth={2} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => actions.onDelete(account.id, account.name)}
          className="text-destructive hover:bg-destructive/10"
          aria-label={`Delete ${account.name}`}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" strokeWidth={2} />
        </Button>
      </div>
    );
  },
);

AccountActions.displayName = 'AccountActions';
