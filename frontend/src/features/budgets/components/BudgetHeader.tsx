import { Calendar } from 'lucide-react';

interface BudgetHeaderProps {
  budgetMonth: string;
  onMonthChange: (month: string) => void;
}

export function BudgetHeader({ budgetMonth, onMonthChange }: BudgetHeaderProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 md:px-8 pt-6 pb-2 flex justify-end">
      <div className="relative flex items-center">
        <Calendar
          className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="month"
          value={budgetMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          aria-label="Select budget month"
          className="h-9 pl-9 pr-3 bg-card border border-border rounded-lg text-sm font-medium text-foreground hover:border-primary/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    </div>
  );
}
