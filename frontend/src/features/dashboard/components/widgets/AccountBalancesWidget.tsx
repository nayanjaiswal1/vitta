import { Fragment } from 'react';
import { Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import type { Account } from '@/types/entities';
import { isInvestmentAccount } from '@/features/accounts/config/account-type-config';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';

interface Props {
  accounts?: Account[];
  config?: Record<string, any>;
}

export function AccountBalancesWidget({ accounts = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();

  // Money in investment accounts isn't spendable — shown apart from the balance.
  let totalBalance = 0;
  let invested = 0;
  for (const acc of accounts) {
    const balance = Number(acc.balance) || 0;
    if (isInvestmentAccount(acc.type)) invested += balance;
    else totalBalance += balance;
  }

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Account Balances'}
          </h3>
        </div>
        <div className="p-1.5 bg-muted rounded-md">
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      <div className="mb-2">
        <p className="text-xs text-muted-foreground mt-0.5">Total Balance</p>
        <p className="text-large font-bold text-foreground tracking-tight mt-0.5">
          {symbol()}
          {totalBalance.toFixed(2)}
        </p>
        {invested !== 0 && (
          <p className="text-xs text-muted-foreground mt-0.5">
            + {symbol()}
            {invested.toFixed(2)} invested
          </p>
        )}
      </div>

      <div className="h-px bg-border mb-4" />

      {/* Absolute list: the card takes its row's height from its neighbours and scrolls the rest. */}
      <div className="relative min-h-[12rem] flex-1">
        <div className="absolute inset-0 overflow-y-auto pr-1 custom-scrollbar">
          {accounts.map((account, index) => {
            return (
              <Fragment key={account.id}>
                {index > 0 && <div className="h-px bg-border/50 mx-2 my-1" />}
                <div
                  className="group flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/accounts/${account.id}`)}
                >
                  <AccountIcon account={account} size="sm" />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{account.name}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mt-0.5">
                      {account.type}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-foreground font-mono">
                    {symbol()}
                    {(Number(account.balance) || 0).toFixed(2)}
                  </p>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
