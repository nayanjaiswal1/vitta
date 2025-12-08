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
  DollarSign,
  PieChart,
  ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { useCurrency } from '@/hooks/useCurrency';
import { useSubscriptionStatus } from '@/hooks/useFeatureAccess';
import { UsageLimitBanner } from '@/components/feature-gate';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { PageTitle } from '@/components/ui/PageTitle';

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
      // Handle case where response might be wrapped or not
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
    <div className="space-y-8 pb-10">
      <UsageLimitBanner resource="maxBudgets" />

      {/* Page Title */}
      <PageTitle
        title="Budgets"
        description="Track and manage your monthly spending goals"
        actions={
          <>
            <div className="flex items-center bg-white rounded-full shadow-sm border border-gray-200 p-1">
              <button
                onClick={prevYear}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="px-4 font-semibold text-gray-700 min-w-[80px] text-center">
                {selectedYear}
              </span>
              <button
                onClick={nextYear}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={handleCreateClick}
              disabled={isLimitReached}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full font-medium transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-5 h-5" />
              <span>New Budget</span>
            </button>
          </>
        }
      />

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : monthlySummaries?.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm">
          <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No budgets for {selectedYear}</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            Start planning your financial future by creating a budget for this year.
          </p>
          <button
            onClick={handleCreateClick}
            className="text-blue-600 font-semibold hover:text-blue-700 flex items-center gap-2 mx-auto"
          >
            Create your first budget <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                  className="group relative bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-blue-100 transition-all duration-300 cursor-pointer overflow-hidden"
                >
                  {/* Background Decoration */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-transparent rounded-bl-full opacity-50 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {monthName}
                        </h3>
                        <p className="text-sm text-gray-500 font-medium mt-1">
                          {summary.budgetCount}{' '}
                          {summary.budgetCount === 1 ? 'Category' : 'Categories'}
                        </p>
                      </div>
                      <div
                        className={`p-2 rounded-xl ${isOverBudget ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}
                      >
                        {isOverBudget ? (
                          <TrendingUp className="w-5 h-5" />
                        ) : (
                          <PieChart className="w-5 h-5" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500">Spent</span>
                          <span className="font-bold text-gray-900">
                            {symbol()}
                            {summary.totalSpent.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isOverBudget ? 'bg-red-500' : 'bg-blue-500'
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs mt-2">
                          <span
                            className={
                              isOverBudget
                                ? 'text-red-500 font-medium'
                                : 'text-green-600 font-medium'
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
                        <div className="flex items-center gap-2 text-xs font-medium text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                          {summary.overBudgetCount} categories over budget
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
