import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@services/api';
import { Calendar, AlertCircle, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { getDateRangeFromPreset, type DatePreset } from '../config/analytics.config';
import { KPICardsGrid } from '../components/KPICard';
import { QueryBoundary } from '@/design-system';
import { useUrlParams } from '@/hooks/useUrlParams';
import { useCurrency } from '@/hooks/useCurrency';
import { useNavigate } from 'react-router-dom';
import { useCategoryStats } from '../hooks/useCategoryStats';
import { useNetWorth } from '../hooks/useNetWorth';

export default function AnalyticsPageRedesigned() {
  const { symbol } = useCurrency();
  const { getParam, setParams } = useUrlParams();
  const navigate = useNavigate();

  const dateRange = (getParam('range') as DatePreset) || 'thisMonth';
  const startDate = getParam('startDate') || format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const endDate = getParam('endDate') || format(endOfMonth(new Date()), 'yyyy-MM-dd');

  // Fetch analytics data using multiple endpoints (fallback until backend restart)
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
  } = useQuery({
    queryKey: ['analytics-overview', startDate, endDate],
    queryFn: () => analyticsApi.getOverview({ startDate, endDate }),
  });

  const { data: categoryData, isLoading: categoryLoading } = useCategoryStats({
    startDate,
    endDate,
  });

  const { data: trendsData, isLoading: trendsLoading } = useQuery({
    queryKey: ['trends', startDate, endDate],
    queryFn: () => analyticsApi.getTrends({ startDate, endDate }),
  });

  const { data: comparisonData, isLoading: comparisonLoading } = useQuery({
    queryKey: ['comparison', startDate, endDate],
    queryFn: () => analyticsApi.getComparison({ startDate, endDate }),
  });

  const isLoading = overviewLoading || categoryLoading || trendsLoading || comparisonLoading;
  const error = overviewError;

  // Build unified analytics structure from multiple endpoints
  const analytics =
    overview && comparisonData
      ? {
          period: {
            current: {
              startDate: comparisonData.currentPeriod.startDate,
              endDate: comparisonData.currentPeriod.endDate,
            },
            previous: {
              startDate: comparisonData.previousPeriod.startDate,
              endDate: comparisonData.previousPeriod.endDate,
            },
          },
          kpis: {
            income: {
              current: comparisonData.currentPeriod.income,
              previous: comparisonData.previousPeriod.income,
              change: comparisonData.changes.income.amount,
              changePercentage: comparisonData.changes.income.percentage,
              trend: (comparisonData.changes.income.percentage > 0.01
                ? 'UP'
                : comparisonData.changes.income.percentage < -0.01
                  ? 'DOWN'
                  : 'FLAT') as 'UP' | 'DOWN' | 'FLAT',
            },
            expenses: {
              current: comparisonData.currentPeriod.expenses,
              previous: comparisonData.previousPeriod.expenses,
              change: comparisonData.changes.expenses.amount,
              changePercentage: comparisonData.changes.expenses.percentage,
              trend: (comparisonData.changes.expenses.percentage > 0.01
                ? 'UP'
                : comparisonData.changes.expenses.percentage < -0.01
                  ? 'DOWN'
                  : 'FLAT') as 'UP' | 'DOWN' | 'FLAT',
            },
            netSavings: {
              current: comparisonData.currentPeriod.netCashFlow,
              previous: comparisonData.previousPeriod.netCashFlow,
              change: comparisonData.changes.netCashFlow.amount,
              changePercentage:
                comparisonData.currentPeriod.income > 0
                  ? ((comparisonData.currentPeriod.netCashFlow -
                      comparisonData.previousPeriod.netCashFlow) /
                      Math.abs(comparisonData.previousPeriod.netCashFlow || 1)) *
                    100
                  : 0,
              trend: (comparisonData.changes.netCashFlow.amount > 0.01
                ? 'UP'
                : comparisonData.changes.netCashFlow.amount < -0.01
                  ? 'DOWN'
                  : 'FLAT') as 'UP' | 'DOWN' | 'FLAT',
            },
            savingsRate: (() => {
              const currentRate =
                comparisonData.currentPeriod.income > 0
                  ? (comparisonData.currentPeriod.netCashFlow /
                      comparisonData.currentPeriod.income) *
                    100
                  : 0;
              const previousRate =
                comparisonData.previousPeriod.income > 0
                  ? (comparisonData.previousPeriod.netCashFlow /
                      comparisonData.previousPeriod.income) *
                    100
                  : 0;
              const change = currentRate - previousRate;
              const changePercentage =
                previousRate !== 0
                  ? ((currentRate - previousRate) / Math.abs(previousRate)) * 100
                  : 0;
              return {
                current: currentRate,
                previous: previousRate,
                change,
                changePercentage,
                trend: (change > 0.01 ? 'UP' : change < -0.01 ? 'DOWN' : 'FLAT') as
                  | 'UP'
                  | 'DOWN'
                  | 'FLAT',
              };
            })(),
          },
          categoryBreakdown: {
            totalSpent: (categoryData as any)?.totalSpent || 0,
            categories: (categoryData as any)?.categories || [],
          },
          monthlyTrends: (trendsData as any)?.trends || [],
          metadata: {
            hasData: comparisonData.currentPeriod.transactionCount > 0,
            transactionCount: comparisonData.currentPeriod.transactionCount,
            previousTransactionCount: comparisonData.previousPeriod.transactionCount,
          },
        }
      : null;

  const { data: netWorth } = useNetWorth();

  const handleDatePreset = (preset: DatePreset) => {
    const { start, end } = getDateRangeFromPreset(preset);
    setParams({
      range: preset,
      startDate: start,
      endDate: end,
    });
  };

  const handleStartDateChange = (value: string) => {
    setParams({
      range: 'custom',
      startDate: value,
    });
  };

  const handleEndDateChange = (value: string) => {
    setParams({
      range: 'custom',
      endDate: value,
    });
  };

  const hasData = analytics?.metadata?.hasData ?? false;
  const kpis = analytics?.kpis;
  const categoryBreakdown = analytics?.categoryBreakdown;
  const monthlyTrends = analytics?.monthlyTrends;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
        <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {['last7days', 'last30days', 'thisMonth', 'lastMonth', 'thisYear'].map((preset) => (
            <Button
              key={preset}
              variant={dateRange === preset ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => handleDatePreset(preset as DatePreset)}
              className="whitespace-nowrap"
            >
              {preset === 'last7days' && 'Last 7 days'}
              {preset === 'last30days' && 'Last 30 days'}
              {preset === 'thisMonth' && 'This month'}
              {preset === 'lastMonth' && 'Last month'}
              {preset === 'thisYear' && 'This year'}
            </Button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm text-foreground transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          <span className="text-muted-foreground text-sm">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => handleEndDateChange(e.target.value)}
            className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm text-foreground transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
      </div>

      <QueryBoundary
        isLoading={isLoading}
        error={error}
        data={analytics}
        isEmpty={() => !hasData}
        errorTitle="Failed to load analytics data"
        errorDescription="Please try again."
        empty={
          <EmptyState
            icon={AlertCircle}
            title="No data available"
            description="There are no transactions for the selected period."
            action={{ label: 'Add Transaction', onClick: () => navigate('/transactions') }}
            secondaryAction={{
              label: 'View This Month',
              onClick: () => handleDatePreset('thisMonth'),
            }}
          />
        }
      >
        {kpis && (
          <>
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Key Performance Indicators
              </h2>
              <KPICardsGrid kpis={kpis} currencySymbol={symbol()} />
            </section>

            <div className="grid items-start gap-4 lg:grid-cols-3">
              {netWorth && (
                <section className="rounded-xl border border-border bg-card p-4 shadow-card">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Net Worth</p>
                      <p className="text-2xl font-bold text-foreground">
                        {symbol()}
                        {(netWorth.current?.netWorth ?? netWorth.netWorth ?? 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Assets</span>
                      <span className="font-semibold text-foreground">
                        {symbol()}
                        {(netWorth.current?.assets ?? netWorth.totalAssets ?? 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Liabilities</span>
                      <span className="font-semibold text-foreground">
                        {symbol()}
                        {(netWorth.current?.liabilities ?? netWorth.totalLiabilities ?? 0).toFixed(
                          2,
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Investments</span>
                      <span className="font-semibold text-foreground">
                        {symbol()}
                        {(netWorth.current?.investments ?? netWorth.totalInvestments ?? 0).toFixed(
                          2,
                        )}
                      </span>
                    </div>
                  </div>
                </section>
              )}

              {monthlyTrends && monthlyTrends.length > 0 && (
                <section className="rounded-xl border border-border bg-card p-4 shadow-card">
                  <h2 className="mb-2 text-sm font-semibold text-foreground">Monthly Trends</h2>
                  <div className="space-y-1">
                    {monthlyTrends.map((month: any) => (
                      <div
                        key={month.month}
                        className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0"
                      >
                        <span className="font-medium text-foreground">{month.month}</span>
                        <div className="flex gap-4">
                          <span className="text-success">
                            {symbol()}
                            {(month.income ?? 0).toFixed(2)}
                          </span>
                          <span className="text-destructive">
                            {symbol()}
                            {(month.expenses ?? 0).toFixed(2)}
                          </span>
                          <span
                            className={`font-semibold ${
                              (month.netCashFlow ?? 0) >= 0 ? 'text-primary' : 'text-warning'
                            }`}
                          >
                            {symbol()}
                            {(month.netCashFlow ?? 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {categoryBreakdown &&
                categoryBreakdown.categories &&
                categoryBreakdown.categories.length > 0 && (
                  <section className="rounded-xl border border-border bg-card p-4 shadow-card">
                    <div className="mb-2 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-foreground">
                        Spending by Category
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Total:{' '}
                        <span className="font-semibold text-foreground">
                          {symbol()}
                          {categoryBreakdown.totalSpent.toFixed(2)}
                        </span>
                      </p>
                    </div>
                    <div className="space-y-2">
                      {categoryBreakdown.categories.map((category: any) => (
                        <div
                          key={category.categoryId || 'uncategorized'}
                          className="p-3"
                        >
                          <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="font-medium text-foreground">
                              {category.categoryName}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                {symbol()}
                                {category.amount.toFixed(2)}
                              </span>
                              <span className="min-w-[3rem] text-right font-semibold text-foreground">
                                {category.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${Math.min(category.percentage, 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
            </div>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
