import { useQuery } from '@tanstack/react-query';
import { analyticsApi, exportApi } from '@services/api';
import { Calendar, Download, TrendingUp, AlertCircle, Plus } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { DATE_PRESETS, getDateRangeFromPreset, type DatePreset } from '../config/analytics.config';
import { KPICardsGrid } from '../components/KPICard';
import { useUrlParams } from '@/hooks/useUrlParams';
import { toast } from 'react-hot-toast';
import { useCurrency } from '@/hooks/useCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import { useNavigate } from 'react-router-dom';

type ExportFormat = 'csv' | 'pdf';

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

  const { data: categoryData, isLoading: categoryLoading } = useQuery({
    queryKey: ['category-breakdown', startDate, endDate],
    queryFn: () => analyticsApi.getCategoryBreakdown({ startDate, endDate }),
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

  const { data: netWorth } = useQuery({
    queryKey: ['net-worth'],
    queryFn: analyticsApi.getNetWorth,
  });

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

  const handleExport = async (format: ExportFormat) => {
    try {
      const exportFilters = {
        startDate,
        endDate,
        includeCharts: format === 'pdf',
      };

      let response;
      if (format === 'csv') {
        response = await exportApi.exportAnalyticsCSV(exportFilters);
      } else if (format === 'pdf') {
        response = await exportApi.exportAnalyticsPDF(exportFilters);
      }

      if (response) {
        const blob = new Blob([response as any], {
          type: format === 'csv' ? 'text/csv' : 'application/pdf',
        });

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast.success(`Analytics exported as ${format.toUpperCase()} successfully!`);
      }
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error(error.message || 'Failed to export analytics');
    }
  };

  const hasData = analytics?.metadata?.hasData ?? false;
  const kpis = analytics?.kpis;
  const categoryBreakdown = analytics?.categoryBreakdown;
  const monthlyTrends = analytics?.monthlyTrends;

  return (
    <div className="space-y-8">
      <PageHeader
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Analytics' }]}
        buttons={[
          {
            label: 'Export PDF',
            icon: Download,
            onClick: () => handleExport('pdf'),
            variant: 'secondary' as const,
          },
          {
            label: 'Export CSV',
            icon: Download,
            onClick: () => handleExport('csv'),
            variant: 'outline' as const,
          },
        ]}
      />

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Date Range</span>
          </div>
        </div>

        <div className="p-4">
          <div className="flex flex-col gap-4">
            {/* Preset Tabs */}
            <div className="inline-flex p-1 bg-muted rounded-lg w-fit">
              {['last7days', 'last30days', 'thisMonth', 'lastMonth', 'thisYear'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => handleDatePreset(preset as DatePreset)}
                  className={`
                    px-4 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap
                    ${
                      dateRange === preset
                        ? 'bg-background text-foreground shadow-card'
                        : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                    }
                  `}
                >
                  {preset === 'last7days' && 'Last 7 days'}
                  {preset === 'last30days' && 'Last 30 days'}
                  {preset === 'thisMonth' && 'This month'}
                  {preset === 'lastMonth' && 'Last month'}
                  {preset === 'thisYear' && 'This year'}
                </button>
              ))}
            </div>

            {/* Custom Date Range */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground font-medium">Custom:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
              <span className="text-muted-foreground text-sm">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-800 dark:bg-red-900/20">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-600 dark:text-red-400">
              Failed to load analytics data. Please try again.
            </p>
          </div>
        </div>
      )}

      {!isLoading && !error && !hasData && (
        <div className="rounded-lg border border-border bg-card p-12 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold text-foreground">No data available</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            There are no transactions for the selected period.
          </p>
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => navigate('/transactions')}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Add Transaction
            </button>
            <button
              onClick={() => handleDatePreset('thisMonth')}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-accent/50"
            >
              <Calendar className="h-4 w-4" />
              View This Month
            </button>
          </div>
        </div>
      )}

      {!isLoading && !error && hasData && kpis && (
        <>
          <section>
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              Key Performance Indicators
            </h2>
            <KPICardsGrid kpis={kpis} currencySymbol={symbol()} />
          </section>

          {netWorth && (
            <section className="rounded-lg bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white shadow-card-hover">
              <h2 className="text-lg font-semibold">Net Worth</h2>
              <p className="mt-2 text-4xl font-bold">
                {symbol()}
                {(netWorth.current?.netWorth ?? netWorth.netWorth ?? 0).toFixed(2)}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm opacity-75">Assets</p>
                  <p className="text-xl font-semibold">
                    {symbol()}
                    {(netWorth.current?.assets ?? netWorth.totalAssets ?? 0).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm opacity-75">Liabilities</p>
                  <p className="text-xl font-semibold">
                    {symbol()}
                    {(netWorth.current?.liabilities ?? netWorth.totalLiabilities ?? 0).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm opacity-75">Investments</p>
                  <p className="text-xl font-semibold">
                    {symbol()}
                    {(netWorth.current?.investments ?? netWorth.totalInvestments ?? 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </section>
          )}

          {monthlyTrends && monthlyTrends.length > 0 && (
            <section className="rounded-lg border border-border bg-card p-6 shadow-card">
              <h2 className="mb-4 text-lg font-semibold text-foreground">Monthly Trends</h2>
              <div className="space-y-3">
                {monthlyTrends.map((month: any) => (
                  <div
                    key={month.month}
                    className="flex items-center justify-between border-b border-border pb-3 last:border-0"
                  >
                    <span className="text-sm font-medium text-foreground">{month.month}</span>
                    <div className="flex gap-6 text-sm">
                      <span className="text-green-600 dark:text-green-400">
                        <span className="font-medium">Income:</span> {symbol()}
                        {(month.income ?? 0).toFixed(2)}
                      </span>
                      <span className="text-red-600 dark:text-red-400">
                        <span className="font-medium">Expenses:</span> {symbol()}
                        {(month.expenses ?? 0).toFixed(2)}
                      </span>
                      <span
                        className={`font-semibold ${
                          (month.netCashFlow ?? 0) >= 0
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-yellow-600 dark:text-yellow-400'
                        }`}
                      >
                        <span className="font-medium">Net:</span> {symbol()}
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
              <section className="rounded-lg border border-border bg-card p-6 shadow-card">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">Spending by Category</h2>
                  <p className="text-sm text-muted-foreground">
                    Total:{' '}
                    <span className="font-semibold text-foreground">
                      {symbol()}
                      {categoryBreakdown.totalSpent.toFixed(2)}
                    </span>
                  </p>
                </div>
                <div className="space-y-4">
                  {categoryBreakdown.categories.map((category: any) => (
                    <div key={category.categoryId || 'uncategorized'}>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="font-medium text-foreground">{category.categoryName}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground">
                            {symbol()}
                            {category.amount.toFixed(2)}
                          </span>
                          <span className="min-w-[3rem] text-right font-semibold text-foreground">
                            {category.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-blue-600 transition-all"
                          style={{ width: `${Math.min(category.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
        </>
      )}
    </div>
  );
}
