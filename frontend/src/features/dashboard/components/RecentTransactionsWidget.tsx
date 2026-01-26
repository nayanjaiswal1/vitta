import { ArrowUpRight, ArrowDownRight, ArrowRight, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useCurrency } from '@/hooks/useCurrency';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type: 'income' | 'expense';
  category: string;
}

interface Props {
  transactions: Transaction[];
  onViewAll: () => void;
}

export function RecentTransactionsWidget({ transactions, onViewAll }: Props) {
  const { symbol } = useCurrency();
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Latest transactions</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <Clock className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
        {safeTransactions.map((transaction) => (
          <div
            key={transaction.id}
            className="group flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border/50"
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-full ${
                  transaction.type === 'income'
                    ? 'bg-success/10 text-success'
                    : 'bg-destructive/10 text-destructive'
                }`}
              >
                {transaction.type === 'income' ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  {transaction.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  {(() => {
                    try {
                      return format(new Date(transaction.date), 'MMM d, yyyy');
                    } catch (e) {
                      return 'Invalid Date';
                    }
                  })()}
                </p>
              </div>
            </div>
            <p
              className={`text-sm font-semibold font-mono ${
                transaction.type === 'income' ? 'text-success' : 'text-foreground'
              }`}
            >
              {transaction.type === 'income' ? '+' : '-'}
              {symbol()}
              {Math.abs(Number(transaction.amount) || 0).toFixed(2)}
            </p>
          </div>
        ))}

        {safeTransactions.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-center p-4">
            <p className="text-xs text-muted-foreground">No recent transactions</p>
          </div>
        )}
      </div>

      <button
        onClick={onViewAll}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        View All Transactions
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
