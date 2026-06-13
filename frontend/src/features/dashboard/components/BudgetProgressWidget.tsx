import { PieChart, ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface Budget {
  id: string;
  name: string;
  amount: number;
  spent: number;
  category: string;
}

interface Props {
  budgets: Budget[];
  onViewAll: () => void;
}

export function BudgetProgressWidget({ budgets, onViewAll }: Props) {
  const { symbol } = useCurrency();

  const getColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-destructive';
    if (percentage >= 80) return 'bg-warning';
    return 'bg-success';
  };

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Budget Overview</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Monthly tracking</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <PieChart className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
        {budgets.slice(0, 4).map((budget) => {
          const percentage = ((Number(budget.spent) || 0) / (Number(budget.amount) || 1)) * 100;
          const isOverBudget = percentage > 100;

          return (
            <div key={budget.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{budget.name}</span>
                <span className="font-mono text-muted-foreground">
                  <span
                    className={`font-semibold ${isOverBudget ? 'text-destructive' : 'text-foreground'}`}
                  >
                    {symbol()}
                    {(Number(budget.spent) || 0).toFixed(0)}
                  </span>
                  <span className="text-xs mx-1">/</span>
                  {symbol()}
                  {(Number(budget.amount) || 0).toFixed(0)}
                </span>
              </div>

              <div className="relative h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className={`absolute top-0 left-0 h-full rounded-full transition-all duration-500 ease-out ${getColor(percentage)}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-xs">
                <span
                  className={`${isOverBudget ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
                >
                  {percentage.toFixed(0)}% used
                </span>
                <span className="text-muted-foreground">
                  {symbol()}
                  {Math.max((Number(budget.amount) || 0) - (Number(budget.spent) || 0), 0).toFixed(
                    0,
                  )}{' '}
                  left
                </span>
              </div>
            </div>
          );
        })}

        {budgets.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-center p-4">
            <p className="text-xs text-muted-foreground">No active budgets</p>
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={onViewAll}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        Manage Budgets
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
