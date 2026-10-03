import { MonthInput } from '@/components/ui/month-input';

interface BudgetHeaderProps {
  budgetMonth: string;
  onMonthChange: (month: string) => void;
}

export function BudgetHeader({ budgetMonth, onMonthChange }: BudgetHeaderProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 md:px-8 pt-6 pb-2 flex justify-end">
      <MonthInput
        value={budgetMonth}
        onChange={onMonthChange}
        aria-label="Select budget month"
      />
    </div>
  );
}
