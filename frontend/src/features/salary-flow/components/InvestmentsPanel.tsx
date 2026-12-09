import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';
import { useMoney } from '../useSalaryFlow';
import { AmountRow, Panel, ViewAll } from './Panel';

/** Money moved into investment accounts (Zerodha, PPF, an FD…) this month. */
export function InvestmentsPanel({ data }: { data: SalaryFlowData }) {
  const navigate = useNavigate();
  const money = useMoney(data.currency);

  return (
    <Panel title="Investments" action={<ViewAll onClick={() => navigate('/accounts')} />}>
      {data.investments.length === 0 ? (
        <p className="mt-3 flex-1 text-sm text-muted-foreground">
          Nothing moved into an investment account this month. Paying into Zerodha, a SIP or an FD
          counts here once it's a transfer to an investment account.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {data.investments.map((inv) => (
            <AmountRow
              key={inv.accountId}
              icon={<AccountIcon account={inv} size="sm" />}
              name={inv.name}
              amount={money(inv.amount)}
              pct={inv.pct}
              className="rounded-lg border border-border/50 px-3 py-2.5 text-sm"
            />
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2.5 rounded-lg bg-success/[0.08] px-3 py-2.5">
        <span className="rounded-lg bg-success/10 p-2 text-success">
          <TrendingUp className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Total Invested this Month</p>
          <p className="text-base font-bold">{money(data.invested.amount)}</p>
        </div>
        <span className="text-xs font-medium text-success">{data.invested.pct}% of salary</span>
      </div>
    </Panel>
  );
}
