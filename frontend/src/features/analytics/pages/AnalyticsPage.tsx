import { useQuery } from '@tanstack/react-query';
import { analyticsApi, exportApi } from '@services/api';
import { Calendar, Download } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { DATE_PRESETS, getDateRangeFromPreset, type DatePreset } from '../config/analytics.config';
import { SummaryCards } from '@components/cards';
import { getAnalyticsSummaryCards } from '../config/analyticsSummary.config';
import { useUrlParams } from '@/hooks/useUrlParams';
import { toast } from 'react-hot-toast';
import { useCurrency } from '@/hooks/useCurrency';
import { PageHeader } from '@/components/ui/PageHeader';

type ExportFormat = 'csv' | 'pdf';

export default function AnalyticsPage() {
  const { symbol } = useCurrency();
  const { getParam, setParams } = useUrlParams();

  // Get date range from URL, default to 'thisMonth'
  const dateRange = (getParam('range') as DatePreset) || 'thisMonth';
  const startDate = getParam('startDate') || format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const endDate = getParam('endDate') || format(endOfMonth(new Date()), 'yyyy-MM-dd');

  const { data: overview } = useQuery({
    queryKey: ['analytics-overview', startDate, endDate],
    queryFn: () => analyticsApi.getOverview({ startDate, endDate }),
  });

  const { data: categoryBreakdown } = useQuery({
    queryKey: ['category-breakdown', startDate, endDate],
    queryFn: () => analyticsApi.getCategoryBreakdown({ startDate, endDate }),
  });

  const { data: trends } = useQuery({
    queryKey: ['trends', startDate, endDate],
    queryFn: () => analyticsApi.getTrends({ startDate, endDate }),
  });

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

      // Download the file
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

  const overviewData = overview || {
    totalIncome: 0,
    totalExpense: 0,
    netSavings: 0,
    transactionCount: 0,
  };

  const summaryCards = getAnalyticsSummaryCards(overviewData);

  return (
    <div className="space-y-6">
      {/* Page Header */}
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

      {/* Date Range Selector */}
      <div className="rounded-lg bg-card border border-border p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <div className="flex flex-wrap gap-2">
            {['last7days', 'last30days', 'thisMonth', 'lastMonth', 'thisYear'].map((preset) => (
              <button
                key={preset}
                onClick={() => handleDatePreset(preset as DatePreset)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                  dateRange === preset
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-background hover:bg-accent/50'
                }`}
              >
                {preset === 'last7days' && 'Last 7 days'}
                {preset === 'last30days' && 'Last 30 days'}
                {preset === 'thisMonth' && 'This month'}
                {preset === 'lastMonth' && 'Last month'}
                {preset === 'thisYear' && 'This year'}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3">
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <span className="text-muted-foreground">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <SummaryCards cards={summaryCards} />

      {/* Net Worth Card */}
      {netWorth && (
        <div className="rounded-lg bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white shadow-lg">
          <h2 className="text-lg font-semibold">Net Worth</h2>
          <p className="mt-2 text-4xl font-bold">
            {symbol()}
            {(netWorth.netWorth ?? 0).toFixed(2)}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm opacity-75">Assets</p>
              <p className="text-xl font-semibold">
                {symbol()}
                {(netWorth.totalAssets ?? 0).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm opacity-75">Liabilities</p>
              <p className="text-xl font-semibold">
                {symbol()}
                {(netWorth.totalLiabilities ?? 0).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm opacity-75">Investments</p>
              <p className="text-xl font-semibold">
                {symbol()}
                {(netWorth.totalInvestments ?? 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      <div className="rounded-lg bg-white dark:bg-gray-800 p-6 shadow">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Spending by Category
        </h2>
        <div className="mt-4 space-y-4">
          {(categoryBreakdown as any)?.expenses?.map((category: any) => (
            <div key={category.categoryId}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-900 dark:text-white">
                  {category.categoryName}
                </span>
                <span className="text-gray-600 dark:text-gray-400">
                  {symbol()}
                  {(category.amount ?? 0).toFixed(2)} ({(category.percentage ?? 0).toFixed(1)}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div
                  className="h-full bg-blue-600"
                  style={{ width: `${Math.min(category.percentage ?? 0, 100)}%` }}
                />
              </div>
            </div>
          ))}
          {(!(categoryBreakdown as any)?.expenses || (categoryBreakdown as any).expenses.length === 0) && (
            <p className="text-center text-gray-500 dark:text-gray-400">
              No expense data for this period
            </p>
          )}
        </div>
      </div>

      {/* Monthly Trends */}
      <div className="rounded-lg bg-white dark:bg-gray-800 p-6 shadow">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Monthly Trends</h2>
        <div className="mt-4">
          {trends && trends.length > 0 ? (
            <div className="space-y-3">
              {trends.map((month: any) => (
                <div
                  key={month.month}
                  className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-3"
                >
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {month.month}
                  </span>
                  <div className="flex gap-4 text-sm">
                    <span className="text-green-600 dark:text-green-400">
                      Income: {symbol()}
                      {(month.income ?? 0).toFixed(2)}
                    </span>
                    <span className="text-red-600 dark:text-red-400">
                      Expenses: {symbol()}
                      {(month.expense ?? 0).toFixed(2)}
                    </span>
                    <span
                      className={`font-semibold ${
                        (month.savings ?? 0) >= 0
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-yellow-600 dark:text-yellow-400'
                      }`}
                    >
                      Savings: {symbol()}
                      {(month.savings ?? 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 dark:text-gray-400">No trend data available</p>
          )}
        </div>
      </div>

      {/* Transaction Stats */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg bg-white dark:bg-gray-800 p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Transaction Summary
          </h3>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Total Transactions</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {overviewData.transactionCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Average Transaction</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {symbol()}
                {overviewData.transactionCount > 0
                  ? (
                      (overviewData.totalIncome + overviewData.totalExpense) /
                      overviewData.transactionCount
                    ).toFixed(2)
                  : '0.00'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-white dark:bg-gray-800 p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Income vs Expenses
          </h3>
          <div className="mt-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-sm text-gray-600 dark:text-gray-400">Income</p>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className="h-full bg-green-500"
                    style={{
                      width: `${
                        overviewData.totalIncome + overviewData.totalExpense > 0
                          ? (overviewData.totalIncome /
                              (overviewData.totalIncome + overviewData.totalExpense)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 dark:text-gray-400">Expenses</p>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className="h-full bg-red-500"
                    style={{
                      width: `${
                        overviewData.totalIncome + overviewData.totalExpense > 0
                          ? (overviewData.totalExpense /
                              (overviewData.totalIncome + overviewData.totalExpense)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
