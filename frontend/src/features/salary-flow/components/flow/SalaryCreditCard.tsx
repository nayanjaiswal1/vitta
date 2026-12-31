import { format } from 'date-fns';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';

/**
 * The dashboard's one focal point: what is left of the salary. It is the only solid primary
 * surface on the page, so keep other cards neutral.
 */
export function SalaryCreditCard({ data, title }: { data: SalaryFlowData; title?: string }) {
  const money = useMoney(data.currency);
  const { amount, pct } = data.remaining;
  const over = amount < 0;
  return (
    <div className="flex h-full min-w-0 flex-col rounded-card bg-primary p-4 text-primary-foreground">
      <h3 className="text-base font-semibold text-primary-foreground">
        {title || (over ? 'Overspent this month' : 'Left this month')}
      </h3>
      {data.salaryReceived === 0 ? (
        <p className="mt-2 text-sm">
          No income on {data.salaryAccount.name} this month. Pick another month, or the account your
          salary is paid into.
        </p>
      ) : (
        <>
          <p className="mt-2 max-w-full break-words text-4xl font-bold tracking-tight tabular-nums">
            {money(Math.abs(amount))}
          </p>
          <p className="mt-1 text-sm">
            {over
              ? 'more spent and invested than your salary'
              : `${Math.round(pct)}% of your salary not spent or invested`}
          </p>
        </>
      )}
      <div className="mt-auto pt-6 text-sm">
        <p className="font-semibold tabular-nums">{money(data.salaryReceived)} salary</p>
        <p className="truncate">
          {data.salaryAccount.name}
          {data.salaryCredit &&
            `, ${format(new Date(`${data.salaryCredit.date}T00:00:00`), 'd MMM yyyy')}`}
        </p>
      </div>
    </div>
  );
}
