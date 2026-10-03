import { format } from 'date-fns';
import { Landmark } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';

export function SalaryCreditCard({ data }: { data: SalaryFlowData }) {
  const money = useMoney(data.currency);
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-border/60 bg-emerald-500/[0.08] p-4 text-center">
      <span className="rounded-full bg-emerald-500/10 p-3 text-emerald-600">
        <Landmark className="h-6 w-6" />
      </span>
      <p className="mt-3 text-[14px] font-semibold">Salary Credit</p>
      <p className="max-w-full truncate text-[12px] text-muted-foreground">
        {data.salaryAccount.name}
      </p>
      <p className="mt-1 max-w-full break-words text-[22px] font-bold tracking-tight sm:text-[26px]">
        {money(data.salaryReceived)}
      </p>
      {data.salaryCredit && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          {format(new Date(`${data.salaryCredit.date}T00:00:00`), 'd MMM yyyy')}
        </p>
      )}
      <div className="mt-3 w-full border-t border-border/60 pt-3">
        <p className="text-[12px] text-muted-foreground">Remaining</p>
        <p className="max-w-full break-words text-[18px] font-bold tracking-tight">
          {money(data.remaining.amount)}
        </p>
        <p className="text-[11px] text-muted-foreground">{data.remaining.pct}% of salary</p>
      </div>
    </div>
  );
}
