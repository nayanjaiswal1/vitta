/**
 * AccountTableRow - Enterprise table row with design system
 */

import { memo, useCallback } from 'react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '../types';
import { AccountIcon } from './AccountIcon';
import { AccountBalance } from './AccountBalance';
import { ReconciliationStatusBadge } from './ReconciliationStatusBadge';
import { AccountActions } from './AccountActions';
import { AccountTypeBadge } from './AccountTypeBadge';

interface AccountTableRowProps {
  account: AccountWithStatus;
  actions: AccountActionsType;
  /** Callback when row is clicked (navigate to detail) */
  onRowClick: (accountId: string) => void;
}

/**
 * Design system table row
 *
 * Spacing:
 * - Vertical padding: 16px (py-4)
 * - Horizontal padding: 24px (px-6)
 * - Icon-text gap: 16px (gap-4)
 *
 * Typography:
 * - Account name: 14px/500/gray-900
 * - Secondary text: 12px/400/gray-500
 *
 * Accessibility:
 * - Keyboard navigation (Enter/Space)
 * - Focus ring: 2px primary-500
 * - ARIA labels
 */
export const AccountTableRow = memo<AccountTableRowProps>(({ account, actions, onRowClick }) => {
  const handleRowClick = useCallback(() => {
    onRowClick(account.id);
  }, [account.id, onRowClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onRowClick(account.id);
      }
    },
    [account.id, onRowClick],
  );

  return (
    <tr
      className="group hover:bg-muted transition-colors duration-150 cursor-pointer border-b border-border last:border-0"
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${account.name}`}
    >
      {/* Account Name & Icon */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-4">
          <AccountIcon type={account.type} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] leading-[20px] font-medium text-foreground group-hover:text-primary-600 transition-colors truncate">
              {account.name}
            </div>
            <div className="text-[12px] leading-[16px] font-normal text-muted-foreground font-mono mt-1 flex items-center gap-2">
              {account.institutionName && (
                <>
                  <span className="truncate max-w-[140px]">{account.institutionName}</span>
                  <span className="text-gray-300">•</span>
                </>
              )}
              <span>•••• {account.id.slice(-4)}</span>
            </div>
          </div>
        </div>
      </td>

      {/* Account Type */}
      <td className="px-6 py-4 whitespace-nowrap">
        <AccountTypeBadge type={account.type} />
      </td>

      {/* Balance */}
      <td className="px-6 py-4 whitespace-nowrap">
        <AccountBalance amount={account.balance} currency={account.currency} size="md" />
      </td>

      {/* Reconciliation Status */}
      <td className="px-6 py-4 whitespace-nowrap">
        <ReconciliationStatusBadge status={account.reconciliationStatus} />
      </td>

      {/* Actions */}
      <td className="px-6 py-4 whitespace-nowrap">
        <AccountActions account={account} actions={actions} variant="dropdown" />
      </td>
    </tr>
  );
});

AccountTableRow.displayName = 'AccountTableRow';
