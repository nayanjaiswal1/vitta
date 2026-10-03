import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { Tabs, TabsList, TabsTrigger } from '@/design-system';
import { useMoney } from '../useSalaryFlow';
import { monthTransactionsUrl } from '../month';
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
  const navigate = useNavigate();
  const [tab, setTab] = useState('cat');
  const money = useMoney(data.currency);
  const slices = (
    tab === 'cat'
      ? data.categories.map((c) => ({ key: c.categoryId ?? c.name, ...c }))
      : tab === 'budget'
        ? data.spentByBudget.map((b) => ({ key: b.budgetId ?? b.name, ...b }))
        : data.spentByAccount.map((a) => ({ key: a.accountId, ...a }))
  ).map((s, i) => ({ ...s, fill: COLORS[i % COLORS.length] }));

  const open = (s: (typeof slices)[number]) =>
    // Spending no budget covers has no single category to open.
    !('budgetId' in s && !s.budgetId) &&
    navigate(
      monthTransactionsUrl(data.month, {
        type: 'expense',
        ...('accountId' in s
          ? { accountId: s.accountId }
          : 'categoryIds' in s && s.categoryIds?.length
            ? { categoryId: s.categoryIds.join(',') }
            : s.categoryId
              ? { categoryId: s.categoryId }
              : { uncategorized: 'true' }),
      }),
    );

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
            <TabsTrigger value="budget" className="px-2.5 py-1 text-[12px]">
              By Budget
            </TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {slices.length === 0 ? (
        <p className="mt-6 text-center text-[13px] text-muted-foreground">No spending this month</p>
      ) : (
        <div className="mt-2 grid flex-1 grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] items-center gap-3">
          <div className="relative mx-auto h-[170px] w-[170px]">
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
                onClick={() => open(s)}
              />
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
