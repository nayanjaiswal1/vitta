import { BarChart3, ShoppingCart } from 'lucide-react';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { useMoney } from '../../useSalaryFlow';
import { FlowTile } from '../Panel';
import { ColumnHeading } from './ColumnHeading';

const iconClass =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground';

export function UsedForColumn({ data, title }: { data: SalaryFlowData; title?: string }) {
  const money = useMoney(data.currency);
  return (
    <div className="min-w-0">
      <ColumnHeading
        title={title || 'Used For'}
        total={money(data.spent.amount + data.invested.amount)}
        pct={data.spent.pct + data.invested.pct}
      />
      <div className="space-y-2.5">
        <FlowTile
          icon={
            <span className={iconClass}>
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            </span>
          }
          label="Expenses"
          value={money(data.spent.amount)}
          pct={data.usedFor.expensesPct}
        />
        <FlowTile
          icon={
            <span className={iconClass}>
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
          }
          label="Investments"
          value={money(data.invested.amount)}
          pct={data.usedFor.investmentsPct}
        />
      </div>
    </div>
  );
}
