import { useNavigate } from 'react-router-dom';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { cn } from '@/lib/utils';
import { useMoney } from '../../useSalaryFlow';
import { AmountRow, Panel, ViewAll } from '../Panel';

export function CategoryList({ data, className }: { data: SalaryFlowData; className?: string }) {
  const navigate = useNavigate();
  const money = useMoney(data.currency);
  return (
    <Panel
      title={<span className="text-[13px]">Expense Categories</span>}
      action={<ViewAll onClick={() => navigate('/analytics')} />}
      className={cn('p-3 shadow-none', className)}
    >
      {data.categories.length === 0 ? (
        <p className="mt-2 text-[12px] text-muted-foreground">No spending this month</p>
      ) : (
        <ul className="mt-2 space-y-[7px]">
          {data.categories.map((c) => (
            <AmountRow
              key={c.categoryId ?? c.name}
              icon={
                <span
                  className="shrink-0 rounded-md bg-muted p-1.5 text-muted-foreground"
                  style={c.color ? { color: c.color, backgroundColor: `${c.color}1a` } : undefined}
                >
                  <DynamicIcon name={c.icon ?? 'Tag'} fallback="Tag" className="h-3.5 w-3.5" />
                </span>
              }
              name={c.name}
              amount={money(c.amount)}
              pct={c.pct}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}
