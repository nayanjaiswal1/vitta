import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';
import type { Account } from '@/types/entities';
import { isInvestmentAccount } from '@/features/accounts/config/account-type-config';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';

interface Props {
  accounts?: Account[];
  config?: Record<string, any>;
}

export function AccountBalancesWidget({ accounts = [], config }: Props) {
  const navigate = useNavigate();
  const { formatLocale: money } = useCurrency();

  // Money in investment accounts isn't spendable, so it is shown apart from the balance.
  let totalBalance = 0;
  let invested = 0;
  for (const acc of accounts) {
    const balance = Number(acc.balance) || 0;
    if (isInvestmentAccount(acc.type)) invested += balance;
    else totalBalance += balance;
  }

  return (
    <div className="flex h-full flex-col p-4">
      <h3 className="text-base font-semibold">{config?.title || 'Account Balances'}</h3>

      {accounts.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
          No accounts yet
        </p>
      ) : (
        <>
          <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
            {money(totalBalance)}
          </p>
          <p className="text-xs text-muted-foreground">
            Total balance{invested !== 0 && `, plus ${money(invested)} invested`}
          </p>

          {/* Absolute list: the card takes its row's height from its neighbours and scrolls the rest. */}
          <div className="relative -mx-4 -mb-4 mt-3 min-h-[12rem] flex-1 border-t border-border">
            <ul className="custom-scrollbar absolute inset-0 divide-y divide-border/60 overflow-y-auto">
              {accounts.map((account) => (
                <li key={account.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/accounts/${account.id}`)}
                    className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted/60"
                  >
                    <AccountIcon account={account} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{account.name}</span>
                      <span className="block text-xs capitalize text-muted-foreground">
                        {account.type}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {money(
                        Number(account.balance) || 0,
                        account.currency as CurrencyCode | undefined,
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
