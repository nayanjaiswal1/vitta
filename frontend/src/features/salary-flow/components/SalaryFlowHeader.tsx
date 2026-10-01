import { addMonths, format } from 'date-fns';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Landmark } from 'lucide-react';
import type { SalaryFlow } from '@shared/types/salary-flow';
import { Button } from '@/components/ui/button';
import { selectClassName } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { MONTH, toDate } from '../month';

function MonthPicker({ month, onMonth }: { month: string; onMonth: (month: string) => void }) {
  const shift = (by: number) => onMonth(format(addMonths(toDate(month), by), 'yyyy-MM'));
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
      <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => shift(-1)}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <label className="sr-only" htmlFor="salary-flow-month">
        Month
      </label>
      <input
        id="salary-flow-month"
        type="month"
        value={month}
        onChange={(e) => MONTH.test(e.target.value) && onMonth(e.target.value)}
        className={cn(selectClassName(), 'min-w-0 flex-1')}
      />
      <Button variant="outline" size="icon" aria-label="Next month" onClick={() => shift(1)}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function AccountPicker({
  data,
  onAccount,
}: {
  data: SalaryFlow;
  onAccount: (accountId: string) => void;
}) {
  return (
    <label className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
      <Landmark className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">Salary account</span>
      <select
        value={data.salaryAccount?.accountId ?? ''}
        onChange={(e) => onAccount(e.target.value)}
        className={cn(selectClassName(), 'min-w-0 flex-1 sm:max-w-[220px]')}
      >
        {data.salaryAccounts.map((a) => (
          <option key={a.accountId} value={a.accountId}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SalaryFlowHeader({
  month,
  onMonth,
  data,
  onAccount,
}: {
  month: string;
  onMonth: (month: string) => void;
  data?: SalaryFlow;
  onAccount: (accountId: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <ArrowLeftRight className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[20px] font-bold leading-tight">Salary Flow</h1>
          <p className="text-[12px] text-muted-foreground">
            Complete journey of your salary – from credit to current balance
          </p>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <MonthPicker month={month} onMonth={onMonth} />
        {!!data?.salaryAccounts.length && <AccountPicker data={data} onAccount={onAccount} />}
      </div>
    </div>
  );
}
