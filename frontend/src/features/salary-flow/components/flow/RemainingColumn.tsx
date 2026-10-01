import { Wallet } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';
import { cn } from '@/lib/utils';
import { useMoney } from '../../useSalaryFlow';
import { AmountRow, Panel } from '../Panel';

export function RemainingColumn({ data, className }: { data: SalaryFlowData; className?: string }) {
  const money = useMoney(data.currency);
  return (
    <div
      className={cn('grid min-w-0 content-start gap-3 sm:grid-cols-2 lg:grid-cols-1', className)}
    >
      <div className="flex flex-col items-center justify-center rounded-xl bg-emerald-500/[0.08] p-4 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
          <Wallet className="h-5 w-5" />
        </span>
        <p className="mt-2 text-[13px] font-medium">Remaining Balance</p>
        <p className="max-w-full break-words text-[24px] font-bold tracking-tight">
          {money(data.remaining.amount)}
        </p>
        <p className="text-[11px] text-muted-foreground">{data.remaining.pct}% of salary</p>
      </div>
      <Panel
        title={<span className="text-[13px]">Currently in Accounts</span>}
        className="p-3 shadow-none"
      >
        <ul className="mt-2 space-y-1.5">
          {data.currentlyInAccounts.map((a) => (
            <AmountRow
              key={a.accountId}
              icon={<AccountIcon account={a} size="sm" />}
              name={a.name}
              amount={money(a.amount)}
            />
          ))}
        </ul>
      </Panel>
    </div>
  );
}
