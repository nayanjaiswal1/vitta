import { AlertTriangle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/design-system/components/Alert/Alert';
import { Button } from '@/design-system/components/Button/Button';

interface Budget {
  id: string;
  name: string;
  amount: number;
  spent: number;
}

interface BudgetAlertsProps {
  budgets: Budget[];
  onViewBudgets: () => void;
}

export function BudgetAlerts({ budgets, onViewBudgets }: BudgetAlertsProps) {
  if (budgets.length === 0) return null;

  return (
    <Alert variant="warning" className="border-2">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-5 w-5" />
        <div className="flex-1">
          <AlertTitle>Budget Alerts</AlertTitle>
          <AlertDescription>
            {budgets.length} budget(s) approaching or exceeding limits
          </AlertDescription>
        </div>
        <Button
          variant="default"
          size="default"
          onClick={onViewBudgets}
          className="bg-warning text-warning-foreground hover:bg-warning-hover"
        >
          View Budgets
        </Button>
      </div>
    </Alert>
  );
}
