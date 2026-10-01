import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMoney } from '../useSalaryFlow';
import { AmountRow, Panel } from './Panel';

const COLORS = [
  '#3b82f6',
  '#fb7185',
  '#fb923c',
  '#a855f7',
  '#60a5fa',
  '#f43f5e',
  '#8b5cf6',
  '#9ca3af',
];

export function ExpenseBreakdown({
  data,
  className,
}: {
  data: SalaryFlowData;
  className?: string;
}) {
  const [tab, setTab] = useState('cat');
  const money = useMoney(data.currency);
  const slices = (
    tab === 'cat'
      ? data.categories.map((c) => ({ key: c.categoryId ?? c.name, ...c }))
      : data.spentByAccount.map((a) => ({ key: a.accountId, ...a }))
  ).map((s, i) => ({ ...s, fill: COLORS[i % COLORS.length] }));

  return (
    <Panel
      title="Expense Breakdown"
      className={className}
      action={
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-8">
            <TabsTrigger value="cat" className="px-2.5 py-1 text-[12px]">
              By Category
            </TabsTrigger>
            <TabsTrigger value="acct" className="px-2.5 py-1 text-[12px]">
              By Account
            </TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {slices.length === 0 ? (
        <p className="mt-6 text-center text-[13px] text-muted-foreground">No spending this month</p>
      ) : (
        <div className="mt-2 grid flex-1 grid-cols-1 items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
          <div className="relative mx-auto h-[170px] w-[170px] sm:w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {slices.map((s) => (
                    <Cell key={s.key} fill={s.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-[17px] font-bold">{money(data.spent.amount)}</p>
              <p className="text-[11px] text-muted-foreground">Total Expenses</p>
            </div>
          </div>
          <ul className="space-y-[7px]">
            {slices.map((s) => (
              <AmountRow
                key={s.key}
                icon={
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.fill }}
                  />
                }
                name={s.name}
                amount={money(s.amount)}
                pct={s.pct}
              />
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
