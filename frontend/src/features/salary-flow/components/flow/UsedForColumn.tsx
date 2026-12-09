import { BarChart3, ShoppingCart } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';
import { FlowTile } from '../Panel';
import { ColumnHeading } from './ColumnHeading';

export function UsedForColumn({ data }: { data: SalaryFlowData }) {
  const money = useMoney(data.currency);
  const usedForPct = Math.round((data.spent.pct + data.invested.pct) * 100) / 100;
  return (
    <div className="min-w-0">
      <ColumnHeading title="Used For">
        <span className="text-base font-bold text-foreground">
          {money(data.spent.amount + data.invested.amount)}
        </span>{' '}
        ({usedForPct}%)
      </ColumnHeading>
      <div className="space-y-2.5">
        <FlowTile
          icon={
            <span className="rounded-lg bg-destructive/10 p-2 text-destructive">
              <ShoppingCart className="h-5 w-5" />
            </span>
          }
          label="Expenses"
          value={money(data.spent.amount)}
          pct={data.usedFor.expensesPct}
          className="bg-destructive/[0.08]"
        />
        <FlowTile
          icon={
            <span className="rounded-lg bg-warning/15 p-2 text-warning">
              <BarChart3 className="h-5 w-5" />
            </span>
          }
          label="Investments"
          value={money(data.invested.amount)}
          pct={data.usedFor.investmentsPct}
          className="bg-warning/[0.1]"
        />
      </div>
    </div>
  );
}
