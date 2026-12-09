import { format } from 'date-fns';
import { Landmark } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';

export function SalaryCreditCard({ data }: { data: SalaryFlowData }) {
  const money = useMoney(data.currency);
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-border/60 bg-success/[0.08] p-4 text-center">
      <span className="rounded-full bg-success/10 p-3 text-success">
        <Landmark className="h-6 w-6" />
      </span>
      <p className="mt-3 text-sm font-semibold">Salary Credit</p>
      <p className="max-w-full truncate text-xs text-muted-foreground">{data.salaryAccount.name}</p>
      <p className="mt-1 max-w-full break-words text-2xl font-bold tracking-tight sm:text-2xl">
        {money(data.salaryReceived)}
      </p>
      {data.salaryCredit && (
        <p className="mt-1 text-xs text-muted-foreground">
          {format(new Date(`${data.salaryCredit.date}T00:00:00`), 'd MMM yyyy')}
        </p>
      )}
      <div className="mt-3 w-full border-t border-border/60 pt-3">
        <p className="text-xs text-muted-foreground">Remaining</p>
        <p className="max-w-full break-words text-lg font-bold tracking-tight">
          {money(data.remaining.amount)}
        </p>
        <p className="text-xs text-muted-foreground">{data.remaining.pct}% of salary</p>
      </div>
    </div>
  );
}
