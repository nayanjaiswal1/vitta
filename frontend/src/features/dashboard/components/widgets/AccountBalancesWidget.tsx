import { Wallet, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
}

interface Props {
  accounts?: Account[];
  config?: Record<string, any>;
}

export function AccountBalancesWidget({ accounts = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();

  const totalBalance = accounts.reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0);

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Account Balances'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Your liquid assets</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <Wallet className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="mb-4">
        <p className="text-xs text-muted-foreground font-medium">Total Balance</p>
        <p className="text-2xl font-bold text-foreground tracking-tight mt-0.5">
          {symbol()}{totalBalance.toFixed(2)}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {accounts.slice(0, 4).map((account) => (
          <div
            key={account.id}
            className="group flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer border border-transparent hover:border-border/50"
            onClick={() => navigate(`/accounts/${account.id}`)}
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                {account.name}
              </p>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mt-0.5">
                {account.type}
              </p>
            </div>
            <p className="text-sm font-semibold text-foreground font-mono">
              {symbol()}{(Number(account.balance) || 0).toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      {accounts.length > 4 && (
        <button
          onClick={() => navigate('/accounts')}
          className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
        >
          View All Accounts
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
