/**
 * AccountsTable - Enterprise data table with design system
 */

import { memo } from 'react';
import { AccountWithStatus, AccountActions } from '../types';
import { AccountTableRow } from './AccountTableRow';

interface AccountsTableProps {
  accounts: AccountWithStatus[];
  actions: AccountActions;
  onRowClick: (accountId: string) => void;
}

/**
 * Production-ready table with design system
 *
 * Design system:
 * - Border radius: 12px (rounded-xl)
 * - Border: 1px gray-200
 * - Shadow: sm (subtle elevation)
 * - Header bg: gray-50
 * - Header text: 11px/600/gray-700/uppercase/0.5px tracking
 * - Row height: Auto (py-4 = 16px padding)
 * - Column widths: Fixed for consistency
 *
 * Features:
 * - Responsive overflow
 * - Sticky header (optional)
 * - Column alignment
 * - Footer summary
 */
export const AccountsTable = memo<AccountsTableProps>(({ accounts, actions, onRowClick }) => {
  return (
    <div className="bg-card rounded-card shadow-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border">
          <colgroup>
            <col style={{ width: 'auto', minWidth: '280px' }} /> {/* Account */}
            <col style={{ width: '140px' }} /> {/* Type */}
            <col style={{ width: '160px' }} /> {/* Balance */}
            <col style={{ width: '160px' }} /> {/* Status */}
            <col style={{ width: '80px' }} /> {/* Actions */}
          </colgroup>
          <thead>
            <tr className="bg-muted">
              <th
                scope="col"
                className="px-6 py-3 text-left text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide"
              >
                Account
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide"
              >
                Type
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide"
              >
                Balance
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-right text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {accounts.map((account) => (
              <AccountTableRow
                key={account.id}
                account={account}
                actions={actions}
                onRowClick={onRowClick}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Table footer with summary */}
      <div className="bg-muted px-6 py-3 border-t border-border">
        <p className="text-[12px] leading-[16px] font-medium text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{accounts.length}</span>{' '}
          {accounts.length === 1 ? 'account' : 'accounts'}
        </p>
      </div>
    </div>
  );
});

AccountsTable.displayName = 'AccountsTable';
