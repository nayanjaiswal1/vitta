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
import { isCashAccount, getAccountSubtitle } from '../config/account-type-config';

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
      {accounts.map((account) => {
        const isArchived = account.isActive === false;
        const isCash = isCashAccount(account.type);
        const subtitle = getAccountSubtitle(account);
        return (
          <div
            key={account.id}
            className={`group bg-card rounded-card shadow-card border border-border hover:shadow-card-hover hover:border-border-strong transition-all duration-200 overflow-hidden cursor-pointer ${isArchived ? 'opacity-60' : ''}`}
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
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {account.name}
                  </h3>
                  {isArchived && (
                    <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded border border-border bg-muted/30 text-muted-foreground">
                      Archived
                    </span>
                  )}
                </div>
                {subtitle && <p className="text-sm text-muted-foreground mb-2">{subtitle}</p>}
                <p className="text-xs text-muted-foreground font-mono">
                  •••• {account.id.slice(-4)}
                </p>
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
                {!isCash && (
                  <ReconciliationStatusBadge
                    status={account.reconciliationStatus as ReconciliationStatus}
                  />
                )}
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
        );
      })}
    </div>
  );
});

AccountStackedView.displayName = 'AccountStackedView';
