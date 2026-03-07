import { Calendar } from 'lucide-react';

interface BudgetHeaderProps {
  budgetMonth: string;
  onMonthChange: (month: string) => void;
}

export function BudgetHeader({ budgetMonth, onMonthChange }: BudgetHeaderProps) {
  const formattedDate = new Date(budgetMonth + '-01').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-8 pt-10 pb-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Budget Planning
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
            Create Budget
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl">
            Define your spending strategy for{' '}
            <span className="font-semibold text-foreground">{formattedDate}</span>.
          </p>
        </div>

        <div className="relative group flex items-center">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Calendar className="h-5 w-5 text-primary" />
          </div>
          <input
            type="month"
            value={budgetMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            aria-label="Select budget month"
            className="pl-12 pr-4 py-3 cursor-pointer bg-card/60 backdrop-blur-md border border-border shadow-sm rounded-xl text-base font-medium text-foreground hover:border-primary/50 hover:shadow-primary/10 transition-all focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>
    </div>
  );
}
