/**
 * AccountStackedView - Modern card-based layout
 */

import { memo } from 'react';
import {
  AccountWithStatus,
  AccountActions as AccountActionsType,
  ReconciliationStatus,
} from '@/types/account.types';
import type { AccountType } from '@/types/entities';
import { AccountIcon } from './AccountIcon';
import { AccountBalance } from './AccountBalance';
import { ReconciliationStatusBadge } from './ReconciliationStatusBadge';
import { AccountActions } from './AccountActions';
import { AccountBadge } from './AccountBadge';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AccountStackedViewProps {
  accounts: AccountWithStatus[];
  actions: AccountActionsType;
}

/**
 * Professional card grid layout
 *
 * Features:
 * - Responsive grid (1-2-3 columns)
 * - Hover effects with elevation
 * - Card-based design
 * - Action menu integration
 */
export const AccountStackedView = memo<AccountStackedViewProps>(({ accounts, actions }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {accounts.map((account) => (
        <div
          key={account.id}
          className="group bg-card rounded-card shadow-card border border-border hover:shadow-card-hover hover:border-border-strong transition-all duration-200 overflow-hidden cursor-pointer"
          onClick={() => actions.onView(account.id)}
        >
          {/* Card Header */}
          <div className="p-6 border-b border-border-subtle bg-gradient-to-br from-muted/50 to-card">
            <div className="flex items-start justify-between mb-4">
              <AccountIcon type={account.type as AccountType} size="lg" />
              <div onClick={(e) => e.stopPropagation()}>
                <AccountActions account={account} actions={actions} variant="dropdown" />
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                {account.name}
              </h3>
              {(account.institutionName || account.bankName) && (
                <p className="text-sm text-muted-foreground mb-2">
                  {account.institutionName || account.bankName}
                </p>
              )}
              <p className="text-xs text-muted-foreground font-mono">•••• {account.id.slice(-4)}</p>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 space-y-4">
            {/* Balance */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Balance
              </p>
              <AccountBalance amount={account.balance} currency={account.currency} size="lg" />
            </div>

            {/* Type & Status */}
            <div className="flex items-center gap-3 pt-2">
              <AccountBadge type={account.type as AccountType} />
              <ReconciliationStatusBadge
                status={account.reconciliationStatus as ReconciliationStatus}
              />
            </div>

            {/* View Details Link */}
            <div className="pt-2 border-t border-border-subtle">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-primary hover:text-primary-hover gap-1 group-hover:gap-2 transition-all px-0"
              >
                <span>View Details</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});

AccountStackedView.displayName = 'AccountStackedView';
