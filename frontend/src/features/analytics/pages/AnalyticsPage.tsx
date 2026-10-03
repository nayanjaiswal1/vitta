import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, parse } from 'date-fns';
import { analyticsApi } from '@services/api';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';
import { useCategoryStats } from '../hooks/useCategoryStats';
import { KPICardsGrid } from '../components/KPICard';
import { type DatePreset } from '../config/analytics.config';

const TREND_MONTHS = 6;
const TOP_CATEGORIES = 8;

interface Props {
  startDate: string;
  endDate: string;
  onPreset: (preset: DatePreset) => void;
}

export default function AnalyticsPage({ startDate, endDate, onPreset }: Props) {
  const { format: money } = useCurrency();
  const navigate = useNavigate();

  const comparison = useQuery({
    queryKey: ['comparison', startDate, endDate],
    queryFn: () => analyticsApi.getComparison({ startDate, endDate }),
  });
  const { data: categoryData } = useCategoryStats({ startDate, endDate });
  const { data: trendsData } = useQuery({
    queryKey: ['trends', TREND_MONTHS],
    queryFn: () => analyticsApi.getTrends({ months: TREND_MONTHS }),
  });

  const cur = comparison.data?.currentPeriod;
  const prev = comparison.data?.previousPeriod;
  const rate = (p?: { income: number; netCashFlow: number }) =>
    p && p.income > 0 ? (p.netCashFlow / p.income) * 100 : 0;

  const trends = ((trendsData as any)?.trends ?? []).map((t: any) => ({
    ...t,
    label: format(parse(t.month, 'yyyy-MM', new Date()), 'MMM'),
  }));
  const categories: any[] = (categoryData as any)?.categories ?? [];
  const totalSpent: number = (categoryData as any)?.totalSpent ?? 0;
  const txLink = (filter = '') =>
    `/transactions?type=expense&startDate=${startDate}&endDate=${endDate}${filter}`;

  return (
    <QueryBoundary
      isLoading={comparison.isLoading}
      error={comparison.error}
      data={comparison.data}
      isEmpty={() => !cur?.transactionCount}
      errorTitle="Failed to load analytics"
      empty={
        <EmptyState
          icon={AlertCircle}
          title="No transactions in this period"
          description="Pick another period or add a transaction."
          action={{ label: 'Add transaction', onClick: () => navigate('/transactions') }}
          secondaryAction={{ label: 'Last month', onClick: () => onPreset('lastMonth') }}
        />
      }
    >
      {cur && prev && (
        <div className="space-y-4">
          <KPICardsGrid
            format={money}
            kpis={[
              { label: 'Income', current: cur.income, previous: prev.income },
              {
                label: 'Spent',
                current: cur.expenses,
                previous: prev.expenses,
                lowerIsBetter: true,
              },
              { label: 'Saved', current: cur.netCashFlow, previous: prev.netCashFlow },
              { label: 'Savings rate', current: rate(cur), previous: rate(prev), percent: true },
            ]}
          />

          <div className="grid gap-4 lg:grid-cols-5">
            <section className="rounded-xl border border-border bg-card p-4 lg:col-span-3">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Income vs spending · last {TREND_MONTHS} months
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends} barGap={2}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      tickFormatter={(v: number) =>
                        Intl.NumberFormat('en', { notation: 'compact' }).format(v)
                      }
                    />
                    <Tooltip formatter={(v: number) => money(v)} />
                    <Legend iconType="circle" iconSize={8} />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="hsl(var(--success))"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Spent"
                      fill="hsl(var(--destructive))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-foreground">Where the money went</h2>
                <Link to={txLink()} className="text-xs text-primary hover:underline">
                  {money(totalSpent)} · view all
                </Link>
              </div>
              {categories.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No spending.</p>
              ) : (
                <ul className="space-y-1">
                  {categories.slice(0, TOP_CATEGORIES).map((c) => (
                    <li key={c.categoryId || 'uncategorized'}>
                      <Link
                        to={txLink(
                          c.categoryId ? `&categoryId=${c.categoryId}` : '&uncategorized=true',
                        )}
                        className="block rounded-md px-2 py-1.5 hover:bg-muted"
                      >
                        <div className="flex justify-between text-sm">
                          <span className="truncate text-foreground">{c.categoryName}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {money(c.amount)}
                            <span className="ml-2 inline-block w-10 text-right">
                              {c.percentage.toFixed(0)}%
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.min(c.percentage, 100)}%` }}
                          />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </QueryBoundary>
  );
}
