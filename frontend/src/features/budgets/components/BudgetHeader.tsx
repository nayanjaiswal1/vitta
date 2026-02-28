import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface BudgetHeaderProps {
  budgetMonth: string;
  onMonthChange: (month: string) => void;
}

export function BudgetHeader({ budgetMonth, onMonthChange }: BudgetHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-card border-b border-border">
      <div className="max-w-6xl mx-auto px-6 md:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/budgets')}
              className="p-3 hover:bg-muted rounded-lg transition-colors"
              aria-label="Back to budgets"
            >
              <ArrowLeft className="h-5 w-5 text-muted-foreground" />
            </button>
            <div>
              <h1 className="text-4xl font-bold text-foreground tracking-tight">Create Budget</h1>
              <p className="text-sm text-muted-foreground mt-1.5">
                Define spending limits for{' '}
                {new Date(budgetMonth + '-01').toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <input
            type="month"
            value={budgetMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            aria-label="Select budget month"
            className="px-4 py-3 bg-background border border-input rounded-lg text-sm font-medium text-foreground hover:border-ring transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent shadow-card"
          />
        </div>
      </div>
    </div>
  );
}
