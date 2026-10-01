import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeftRight, BarChart3, Briefcase, ShoppingCart, Wallet } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { Card } from '@/components/ui/card';
import { useMoney } from '../useSalaryFlow';

const ofSalary = (pct: number) => `${pct}% of salary`;

export function SalaryStatCards({ data }: { data: SalaryFlowData }) {
  const navigate = useNavigate();
  const money = useMoney(data.currency);
  const credit = data.salaryCredit;

  const cards = [
    {
      icon: Briefcase,
      iconWrap: 'bg-emerald-500/10 text-emerald-600',
      label: 'Salary Received',
      value: money(data.salaryReceived),
      sub: credit
        ? `${format(new Date(`${credit.date}T00:00:00`), 'd MMM yyyy')} • ${data.salaryAccount.name}`
        : `No income on ${data.salaryAccount.name} yet`,
      onView: credit ? () => navigate(`/transactions?transactionId=${credit.id}`) : undefined,
    },
    {
      icon: ArrowLeftRight,
      iconWrap: 'bg-blue-500/10 text-blue-600',
      label: 'Transferred to Other Accounts',
      value: money(data.transferred.amount),
      sub: ofSalary(data.transferred.pct),
    },
    {
      icon: ShoppingCart,
      iconWrap: 'bg-rose-500/10 text-rose-500',
      label: 'Total Spent',
      value: money(data.spent.amount),
      sub: ofSalary(data.spent.pct),
    },
    {
      icon: BarChart3,
      iconWrap: 'bg-blue-500/10 text-blue-600',
      label: 'Invested',
      value: money(data.invested.amount),
      sub: ofSalary(data.invested.pct),
    },
    {
      icon: Wallet,
      iconWrap: 'bg-emerald-500/10 text-emerald-600',
      label: 'Remaining',
      value: money(data.remaining.amount),
      sub: ofSalary(data.remaining.pct),
    },
  ];

  return (
    // ponytail: auto-fit instead of breakpoints, so the sidebar's width doesn't squeeze 5 cards.
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-3">
      {cards.map((c) => (
        <Card key={c.label} className="flex min-w-0 items-start gap-3 p-3.5">
          <span className={`shrink-0 rounded-lg p-2.5 ${c.iconWrap}`}>
            <c.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] text-muted-foreground">{c.label}</p>
            <p className="truncate text-[19px] font-bold tracking-tight text-foreground">
              {c.value}
            </p>
            <p className="text-[11px] text-muted-foreground">{c.sub}</p>
            {c.onView && (
              <button
                type="button"
                onClick={c.onView}
                className="mt-0.5 text-[12px] font-medium text-primary hover:underline"
              >
                View Transaction
              </button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
