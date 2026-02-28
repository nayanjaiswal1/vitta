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
import { Button, Card } from '@/design-system';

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
          <h1 className="text-2xl font-semibold text-foreground">Budgets</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track your monthly spending goals</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Year Selector */}
          <div className="flex items-center bg-card border border-border rounded-lg">
            <button
              onClick={prevYear}
              className="p-2 hover:bg-accent/50 rounded-l-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
            <span className="px-4 text-sm font-medium text-foreground min-w-[60px] text-center">
              {selectedYear}
            </span>
            <button
              onClick={nextYear}
              className="p-2 hover:bg-accent/50 rounded-r-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          {/* Create Button */}
          <Button onClick={handleCreateClick} disabled={isLimitReached}>
            <Plus className="w-4 h-4" />
            <span>New Budget</span>
          </Button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : monthlySummaries?.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg border border-border">
          <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-1">
            No budgets for {selectedYear}
          </h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
            Start planning your finances by creating your first budget.
          </p>
          <button
            onClick={handleCreateClick}
            className="text-sm text-primary font-medium hover:text-primary/80 transition-colors"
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
                  className="group bg-card border border-border rounded-lg p-4 hover:border-primary/50 hover:shadow-card transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                        {monthName}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {summary.budgetCount}{' '}
                        {summary.budgetCount === 1 ? 'category' : 'categories'}
                      </p>
                    </div>
                    <div
                      className={`p-2 rounded-lg ${isOverBudget ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}`}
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
                        <span className="text-muted-foreground">Spent</span>
                        <span className="font-semibold text-foreground">
                          {symbol()}
                          {summary.totalSpent.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOverBudget ? 'bg-destructive' : 'bg-primary'
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs mt-1.5">
                        <span
                          className={
                            isOverBudget
                              ? 'text-destructive font-medium'
                              : 'text-success font-medium'
                          }
                        >
                          {percentage.toFixed(0)}% used
                        </span>
                        <span className="text-muted-foreground/70">
                          Limit: {symbol()}
                          {summary.totalBudget.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {summary.overBudgetCount > 0 && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-destructive bg-destructive/10 px-2 py-1.5 rounded">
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
