/**
 * AccountActions - WCAG AAA compliant action buttons
 * Refactored to use config-driven dropdown menu
 */

import { memo } from 'react';
import { Edit2, RefreshCcw, Archive, ArchiveRestore } from 'lucide-react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
import { Button } from '@/components/ui/button';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import { isCashAccount } from '../config/account-type-config';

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
    const isArchived = account.isActive === false;
    // Cash has no statement, and archived accounts can't receive transactions.
    const canSync = !isCashAccount(account.type) && !isArchived;

    const menuActions: MenuActionItem[] = [
      ...(!canSync
        ? []
        : [
            {
              id: 'sync-statement',
              icon: RefreshCcw,
              label: 'Sync Statement',
              onClick: () => {
                actions.onSyncStatement(account);
              },
            },
          ]),
      {
        id: 'edit',
        icon: Edit2,
        label: 'Edit Details',
        onClick: () => {
          actions.onEdit(account);
        },
      },
      isArchived
        ? {
            id: 'restore',
            icon: ArchiveRestore,
            label: 'Restore Account',
            onClick: () => {
              actions.onRestore(account.id, account.name);
            },
            separator: 'before',
          }
        : {
            id: 'delete',
            icon: Archive,
            label: 'Archive Account',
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
        {canSync && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => actions.onSyncStatement(account)}
            className="text-primary hover:bg-primary/10"
            aria-label={`Sync statement for ${account.name}`}
            title="Sync statement"
          >
            <RefreshCcw className="h-4 w-4" strokeWidth={2} />
          </Button>
        )}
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
        {isArchived ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => actions.onRestore(account.id, account.name)}
            className="text-primary hover:bg-primary/10"
            aria-label={`Restore ${account.name}`}
            title="Restore"
          >
            <ArchiveRestore className="h-4 w-4" strokeWidth={2} />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => actions.onDelete(account.id, account.name)}
            className="text-destructive hover:bg-destructive/10"
            aria-label={`Archive ${account.name}`}
            title="Archive"
          >
            <Archive className="h-4 w-4" strokeWidth={2} />
          </Button>
        )}
      </div>
    );
  },
);

AccountActions.displayName = 'AccountActions';
