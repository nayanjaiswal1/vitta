import { format } from 'date-fns';
import { Landmark } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';

export function SalaryCreditCard({ data }: { data: SalaryFlowData }) {
  const money = useMoney(data.currency);
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl bg-emerald-500/[0.08] p-4 text-center">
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
    </div>
  );
}
