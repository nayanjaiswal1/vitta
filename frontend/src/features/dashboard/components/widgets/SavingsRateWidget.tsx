import { PiggyBank, ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface Props {
  income?: number;
  expenses?: number;
  savings?: number;
  config?: Record<string, any>;
}

export function SavingsRateWidget({ income = 0, expenses = 0, savings = 0, config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const numIncome = Number(income) || 0;
  const numExpenses = Number(expenses) || 0;
  const numSavings = Number(savings) || 0;

  const savingsRate = numIncome > 0 ? (numSavings / numIncome) * 100 : 0;
  const targetRate = config?.targetRate || 20;
  const isTargetMet = savingsRate >= targetRate;

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Savings Rate'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Monthly goal</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <PiggyBank className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center mb-4">
        <div className="relative inline-flex items-center justify-center">
          <svg className="transform -rotate-90 w-32 h-32">
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              className="text-muted-foreground/20"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={`${2 * Math.PI * 56}`}
              strokeDashoffset={`${2 * Math.PI * 56 * (1 - Math.min(savingsRate, 100) / 100)}`}
              className={`transition-all duration-1000 ease-out ${isTargetMet ? 'text-success' : 'text-warning'}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`text-3xl font-bold tracking-tight ${isTargetMet ? 'text-success' : 'text-warning'}`}
            >
              {savingsRate.toFixed(1)}%
            </span>
            <span className="text-xs text-muted-foreground font-medium mt-0.5">of income</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center p-2 rounded-lg bg-muted/20">
          <span className="text-xs text-muted-foreground font-medium">Saved</span>
          <span className="text-xs font-semibold text-success font-mono">
            {symbol()}
            {numSavings.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 rounded-lg bg-muted/20">
            <p className="text-xs text-muted-foreground font-medium mb-0.5">Income</p>
            <p className="text-xs font-semibold text-foreground font-mono">
              {symbol()}
              {numIncome.toFixed(0)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-muted/20">
            <p className="text-xs text-muted-foreground font-medium mb-0.5">Expenses</p>
            <p className="text-xs font-semibold text-foreground font-mono">
              {symbol()}
              {numExpenses.toFixed(0)}
            </p>
          </div>
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/analytics')}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        View Details
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
