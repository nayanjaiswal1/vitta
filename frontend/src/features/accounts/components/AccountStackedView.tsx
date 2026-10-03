/**
 * AccountStackedView - card grid (light + dark), one card per account
 */

import { memo } from 'react';
import type { KeyboardEvent } from 'react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
import type { ReconciliationStatus } from '@/types/account.types';
import type { AccountType } from '@/types/entities';
import { AccountIcon } from './AccountIcon';
import { AccountBalance } from './AccountBalance';
import { ReconciliationStatusBadge } from './ReconciliationStatusBadge';
import { AccountActions } from './AccountActions';
import { AccountBadge } from './AccountBadge';
import { getAccountSubtitle } from '../config/account-type-config';

interface AccountStackedViewProps {
  accounts: AccountWithStatus[];
  actions: AccountActionsType;
}

export const AccountStackedView = memo<AccountStackedViewProps>(({ accounts, actions }) => {
  const openOnKey = (e: KeyboardEvent, id: string) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      actions.onView(id);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {accounts.map((account) => {
        const isArchived = account.isActive === false;
        const subtitle = getAccountSubtitle(account);
        const last4 = account.accountNumber?.slice(-4) ?? account.id.slice(-4);
        return (
          <div
            key={account.id}
            role="button"
            tabIndex={0}
            aria-label={`${account.name}, view details`}
            onClick={() => actions.onView(account.id)}
            onKeyDown={(e) => openOnKey(e, account.id)}
            className={`group relative cursor-pointer rounded-xl border border-border bg-card p-3 shadow-sm transition-all duration-200 motion-reduce:transition-none hover:border-border-strong hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isArchived ? 'opacity-60' : ''}`}
          >
            <div className="absolute -top-2.5 right-4 bg-card px-1.5">
              <AccountBadge type={account.type as AccountType} showIcon={false} />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="relative shrink-0">
                <AccountIcon account={account} size="sm" />
                <ReconciliationStatusBadge
                  status={account.reconciliationStatus as ReconciliationStatus}
                  iconOnly
                  className="absolute -bottom-1 -right-1"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-semibold text-foreground">{account.name}</h3>
                  {isArchived && (
                    <span className="rounded border border-border bg-muted/30 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Archived
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {subtitle ? `${subtitle} · ` : ''}
                  <span className="font-mono">•••• {last4}</span>
                </p>
              </div>
              <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                <AccountActions account={account} actions={actions} variant="dropdown" />
              </div>
            </div>

            <div className="mt-2 flex items-end justify-between gap-3 border-t border-border pt-2">
              <AccountBalance amount={account.balance} currency={account.currency} size="md" />
            </div>
          </div>
        );
      })}
    </div>
  );
});

AccountStackedView.displayName = 'AccountStackedView';
