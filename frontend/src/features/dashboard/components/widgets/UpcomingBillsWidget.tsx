import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { useCurrency } from '@/hooks/useCurrency';
import { useNavigate } from 'react-router-dom';
import type { Bill as ApiBill } from '@/types/api.types';
import { Button } from '@/components/ui/button';

interface Bill extends ApiBill {
  category?: string;
}

interface Props {
  bills?: Bill[];
  config?: Record<string, any>;
}

export function UpcomingBillsWidget({ bills = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const upcomingBills = bills
    .filter((bill) => !bill.isPaid)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const totalAmount = upcomingBills.reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);

  const getDaysUntilDue = (dueDate: string) => {
    return differenceInDays(new Date(dueDate), new Date());
  };

  const getDueDateColor = (dueDate: string) => {
    const days = getDaysUntilDue(dueDate);
    if (days < 0) return 'text-destructive';
    if (days <= 3) return 'text-warning';
    return 'text-muted-foreground';
  };

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Upcoming Bills'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Next 30 days</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <Calendar className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="mb-4 p-3 bg-primary/5 rounded-xl border border-primary/10">
        <p className="text-xs text-muted-foreground font-medium mb-0.5">Total Due</p>
        <p className="text-2xl font-bold text-foreground tracking-tight">
          {symbol()}
          {totalAmount.toFixed(2)}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {upcomingBills.map((bill) => {
          const daysUntil = getDaysUntilDue(bill.dueDate);
          return (
            <div
              key={bill.id}
              className="group flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border/50"
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">
                  {bill.name}
                </p>
                <p className="text-xs text-muted-foreground">{bill.category}</p>
              </div>
              <div className="text-right ml-3">
                <p className="text-xs font-semibold text-foreground font-mono">
                  {symbol()}
                  {(Number(bill.amount) || 0).toFixed(2)}
                </p>
                <div className="flex items-center justify-end gap-1 mt-0.5">
                  <Clock className={`h-3 w-3 ${getDueDateColor(bill.dueDate)}`} />
                  <p className={`text-xs font-medium ${getDueDateColor(bill.dueDate)}`}>
                    {daysUntil < 0 && 'Overdue'}
                    {daysUntil === 0 && 'Today'}
                    {daysUntil === 1 && 'Tomorrow'}
                    {daysUntil > 1 && `${daysUntil} days`}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {upcomingBills.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <Clock className="h-6 w-6 text-muted-foreground/50 mb-2" />
            <p className="text-xs text-muted-foreground">No upcoming bills</p>
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/bills')}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        View Calendar
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
