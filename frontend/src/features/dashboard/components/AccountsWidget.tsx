import { useCurrency } from '@/hooks/useCurrency';
import type { Account } from '@/types/entities';
import { Button } from '@/components/ui/button';

interface AccountsWidgetProps {
  accounts: Account[] | undefined;
  onViewAll: () => void;
  maxDisplay?: number;
}

export function AccountsWidget({ accounts, onViewAll, maxDisplay = 4 }: AccountsWidgetProps) {
  const { symbol } = useCurrency();
  return (
    <div className="rounded-lg bg-card p-6 shadow border border-border">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Accounts</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={onViewAll}
          className="text-primary hover:text-primary/80 transition-colors"
        >
          View All
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        {!accounts || accounts.length === 0 ? (
          <p className="text-center text-muted-foreground">No accounts</p>
        ) : (
          accounts.slice(0, maxDisplay).map((account) => (
            <div
              key={account.id}
              className="flex items-center justify-between border-b border-border pb-3"
            >
              <div>
                <p className="font-medium text-foreground">{account.name}</p>
                <p className="text-sm capitalize text-muted-foreground">{account.type}</p>
              </div>
              <p className="font-semibold text-foreground">
                {symbol()}
                {Number(account.balance).toFixed(2)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
