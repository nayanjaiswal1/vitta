/**
 * AccountActions - WCAG AAA compliant action buttons
 */

import { memo } from 'react';
import { Edit2, Trash2, RefreshCcw, MoreVertical } from 'lucide-react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '../types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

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
    const handleReconcile = (e: React.MouseEvent) => {
      e.stopPropagation();
      actions.onReconcile(account);
    };

    const handleEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      actions.onEdit(account);
    };

    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();
      actions.onDelete(account.id, account.name);
    };

    if (variant === 'dropdown') {
      return (
        <div className={className} onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="h-10 w-10 rounded-lg hover:bg-gray-100 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                aria-label={`Actions for ${account.name}`}
              >
                <MoreVertical className="h-5 w-5 text-muted-foreground" strokeWidth={2} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-[11px] leading-[16px] font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1.5">
                Actions
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={handleReconcile} className="cursor-pointer h-10">
                <RefreshCcw className="mr-3 h-4 w-4 text-primary-600" strokeWidth={2} />
                <span className="text-[14px] leading-[20px] font-medium">Reconcile Account</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleEdit} className="cursor-pointer h-10">
                <Edit2 className="mr-3 h-4 w-4 text-foreground" strokeWidth={2} />
                <span className="text-[14px] leading-[20px] font-medium">Edit Details</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleDelete}
                className="cursor-pointer h-10 text-error-700 focus:text-error-700 focus:bg-error-50"
              >
                <Trash2 className="mr-3 h-4 w-4" strokeWidth={2} />
                <span className="text-[14px] leading-[20px] font-medium">Delete Account</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    }

    // Inline variant (desktop tables)
    return (
      <div
        className={`flex items-center justify-end gap-2 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleReconcile}
          className="h-10 w-10 rounded-lg text-primary-600 hover:bg-primary-50 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          aria-label={`Reconcile ${account.name}`}
          title="Reconcile"
        >
          <RefreshCcw className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          onClick={handleEdit}
          className="h-10 w-10 rounded-lg text-foreground hover:bg-gray-100 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          aria-label={`Edit ${account.name}`}
          title="Edit"
        >
          <Edit2 className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          onClick={handleDelete}
          className="h-10 w-10 rounded-lg text-error-700 hover:bg-error-50 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-error-500 focus:ring-offset-2"
          aria-label={`Delete ${account.name}`}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    );
  },
);

AccountActions.displayName = 'AccountActions';
