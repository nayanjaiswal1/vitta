import { differenceInCalendarDays, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import type { Bill } from '@/types/api.types';
import { Button } from '@/design-system';

interface Props {
  bills?: Bill[];
  config?: Record<string, any>;
}

const dueLabel = (days: number) => {
  if (days < 0) return 'Overdue';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
};

const dueColor = (days: number) => {
  if (days < 0) return 'text-destructive';
  if (days <= 3) return 'text-warning';
  return 'text-muted-foreground';
};

export function UpcomingBillsWidget({ bills = [], config }: Props) {
  const navigate = useNavigate();
  const { formatLocale: money } = useCurrency();
  const upcoming = bills
    .filter((bill) => !bill.isPaid)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const total = upcoming.reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);

  return (
    <div className="flex h-full flex-col p-4">
      <h3 className="text-base font-semibold">{config?.title || 'Upcoming Bills'}</h3>

      {upcoming.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
          Nothing due in the next 30 days
        </p>
      ) : (
        <>
          <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">{money(total)}</p>
          <p className="text-xs text-muted-foreground">Due in the next 30 days</p>
          <ul className="mt-3 flex-1 divide-y divide-border/60">
            {upcoming.slice(0, 5).map((bill) => {
              const days = differenceInCalendarDays(parseISO(bill.dueDate), new Date());
              return (
                <li key={bill.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{bill.name}</p>
                    <p className={`text-xs ${dueColor(days)}`}>{dueLabel(days)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {money(Number(bill.amount) || 0)}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/settings/reminders')}
        className="mt-auto w-full text-primary"
      >
        Manage reminders
      </Button>
    </div>
  );
}
