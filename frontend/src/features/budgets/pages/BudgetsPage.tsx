import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { budgetsApi } from '@services/api';
import {
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PieChart,
  AlertCircle,
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { useSubscriptionStatus } from '@/hooks/useFeatureAccess';
import { UsageLimitBanner } from '@/components/feature-gate';
import { useSetPageTitle } from '@/contexts/PageTitleContext';

export default function BudgetsPage() {
  useSetPageTitle('Budgets');
  const { symbol } = useCurrency();
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { hasReachedLimit } = useSubscriptionStatus();

  const { data: monthlySummaries, isLoading } = useQuery({
    queryKey: ['monthly-summaries', selectedYear],
    queryFn: async () => {
      const response = await budgetsApi.getMonthlySummaries(selectedYear);
      const data = Array.isArray(response) ? response : (response as any)?.data;
      return Array.isArray(data) ? data : [];
    },
  });

  const isLimitReached = hasReachedLimit('maxBudgets');

  const handleCreateClick = () => {
    if (isLimitReached) {
      navigate('/settings/subscription');
      return;
    }
    navigate('/budgets/new');
  };

  const handleMonthClick = (month: number) => {
    navigate(`/budgets/${selectedYear}/${month}`);
  };

  const nextYear = () => setSelectedYear((prev) => prev + 1);
  const prevYear = () => setSelectedYear((prev) => prev - 1);

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  return (
    <div className="space-y-4">
      <UsageLimitBanner resource="maxBudgets" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Budgets</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track your monthly spending goals</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Year Selector */}
          <div className="flex items-center bg-white border border-gray-300 rounded-lg">
            <button
              onClick={prevYear}
              className="p-2 hover:bg-gray-50 rounded-l-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <span className="px-4 text-sm font-medium text-gray-700 min-w-[60px] text-center">
              {selectedYear}
            </span>
            <button
              onClick={nextYear}
              className="p-2 hover:bg-gray-50 rounded-r-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateClick}
            disabled={isLimitReached}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>New Budget</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : monthlySummaries?.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
          <div className="bg-blue-50 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            No budgets for {selectedYear}
          </h3>
          <p className="text-sm text-gray-500 mb-4 max-w-md mx-auto">
            Start planning your finances by creating your first budget.
          </p>
          <button
            onClick={handleCreateClick}
            className="text-sm text-blue-600 font-medium hover:text-blue-700"
          >
            Create Budget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.isArray(monthlySummaries) &&
            monthlySummaries.map((summary: any) => {
              const percentage =
                summary.totalBudget > 0 ? (summary.totalSpent / summary.totalBudget) * 100 : 0;
              const isOverBudget = percentage > 100;
              const monthName = months[summary.month];

              return (
                <div
                  key={`${summary.year}-${summary.month}`}
                  onClick={() => handleMonthClick(summary.month)}
                  className="group bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {monthName}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {summary.budgetCount}{' '}
                        {summary.budgetCount === 1 ? 'category' : 'categories'}
                      </p>
                    </div>
                    <div
                      className={`p-2 rounded-lg ${isOverBudget ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}
                    >
                      {isOverBudget ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <PieChart className="w-4 h-4" />
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-gray-500">Spent</span>
                        <span className="font-semibold text-gray-900">
                          {symbol()}
                          {summary.totalSpent.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOverBudget ? 'bg-red-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs mt-1.5">
                        <span
                          className={
                            isOverBudget ? 'text-red-600 font-medium' : 'text-green-600 font-medium'
                          }
                        >
                          {percentage.toFixed(0)}% used
                        </span>
                        <span className="text-gray-400">
                          Limit: {symbol()}
                          {summary.totalBudget.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {summary.overBudgetCount > 0 && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-red-600 bg-red-50 px-2 py-1.5 rounded">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {summary.overBudgetCount} over budget
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
