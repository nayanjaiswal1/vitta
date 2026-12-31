import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import { Tabs, TabsList, TabsTrigger } from '@/design-system';
import { useMoney } from '../useSalaryFlow';
import { monthTransactionsUrl } from '../month';
import { AmountRow, Panel } from './Panel';

const SERIES = 6;
/** Six series colours, then the same six at half strength, so no two slices in a list of 12 match. */
const seriesColor = (i: number) =>
  `hsl(var(--series-${(i % SERIES) + 1})${i % (SERIES * 2) < SERIES ? '' : ' / 0.5'})`;

/** Real categories, accounts and budgets get series colours; the leftovers get greys. */
function withColors<T extends object>(slices: T[]): Array<T & { fill: string }> {
  let next = 0;
  return slices.map((s) => {
    const fill =
      'categoryIds' in s && s.categoryIds
        ? 'hsl(var(--muted-foreground) / 0.45)' // Others
        : ('categoryId' in s && !s.categoryId) || ('budgetId' in s && !s.budgetId)
          ? 'hsl(var(--muted-foreground))' // Uncategorized, or not in a budget
          : seriesColor(next++);
    return { ...s, fill };
  });
}

export function ExpenseBreakdown({
  data,
  className,
  title,
}: {
  data: SalaryFlowData;
  className?: string;
  title?: string;
}) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('cat');
  const money = useMoney(data.currency);
  const rows =
    tab === 'cat'
      ? data.categories.map((c) => ({ key: c.categoryId ?? c.name, ...c }))
      : tab === 'budget'
        ? data.spentByBudget.map((b) => ({ key: b.budgetId ?? b.name, ...b }))
        : data.spentByAccount.map((a) => ({ key: a.accountId, ...a }));
  const slices = withColors<(typeof rows)[number]>(rows);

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
      title={title || 'Expense Breakdown'}
      className={className}
      action={
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="cat" className="px-2.5 py-1 text-xs">
              By Category
            </TabsTrigger>
            <TabsTrigger value="acct" className="px-2.5 py-1 text-xs">
              By Account
            </TabsTrigger>
            <TabsTrigger value="budget" className="px-2.5 py-1 text-xs">
              By Budget
            </TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {slices.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">No spending this month</p>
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
              <p className="text-base font-bold">{money(data.spent.amount)}</p>
              <p className="text-xs text-muted-foreground">Total Expenses</p>
            </div>
          </div>
          <ul>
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
