import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBudgetByPeriod } from '../hooks/useBudgetByPeriod';
import {
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PieChart,
  AlertCircle,
  Wallet,
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { useSubscriptionStatus } from '@/hooks/useFeatureAccess';
import { UsageLimitBanner } from '@/components/feature-gate';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { Button, QueryBoundary } from '@/design-system';
import { hasNoDataYet } from '@/lib/utils';
import { MONTH_NAMES, monthIndexToSlug } from '../config/budgets.config';

// Same range the database accepts for a usage period.
const MIN_YEAR = 2000;
const MAX_YEAR = 2200;

export default function BudgetsPage() {
  useSetPageTitle('Budgets');
  const { symbol } = useCurrency();
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { hasReachedLimit } = useSubscriptionStatus();

  const {
    data: monthlySummaries,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useBudgetByPeriod(selectedYear);

  const isLimitReached = hasReachedLimit('maxBudgets');
  const hasNoBudgetsThisYear = hasNoDataYet(
    isLoading,
    false,
    Array.isArray(monthlySummaries) ? monthlySummaries.length : 0,
  );

  const handleCreateClick = () => {
    if (isLimitReached) {
      navigate('/settings');
      return;
    }
    navigate('/budgets/new');
  };

  const nextYear = () => setSelectedYear((prev) => Math.min(prev + 1, MAX_YEAR));
  const prevYear = () => setSelectedYear((prev) => Math.max(prev - 1, MIN_YEAR));

  const months = MONTH_NAMES.map((name) => name.charAt(0).toUpperCase() + name.slice(1));

  return (
    <div className="space-y-4">
      <UsageLimitBanner resource="maxBudgets" />

      {/* Header Actions */}
      <div className="flex w-full items-center justify-end mb-4">
        <div className="flex items-center gap-2">
          {/* Year Selector */}
          <div className="flex items-center bg-card border border-border rounded-lg">
            <Button
              variant="ghost"
              size="icon"
              onClick={prevYear}
              disabled={selectedYear <= MIN_YEAR}
              aria-label="Previous year"
              className="rounded-l-lg rounded-r-none h-9 w-9"
            >
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </Button>
            <span className="px-4 text-sm font-medium text-foreground min-w-[60px] text-center">
              {selectedYear}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={nextYear}
              disabled={selectedYear >= MAX_YEAR}
              aria-label="Next year"
              className="rounded-r-lg rounded-l-none h-9 w-9"
            >
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>

          {/* Payday Planner */}
          <Button variant="outline" onClick={() => navigate('/budgets/payday-planner')}>
            <Wallet className="w-4 h-4" />
            <span>Payday Planner</span>
          </Button>

          {/* Create Button - hidden when this year has no budgets yet, so the empty
              state below is the only place offering to create the first one */}
          {!hasNoBudgetsThisYear && (
            <Button onClick={handleCreateClick} disabled={isLimitReached}>
              <Plus className="w-4 h-4" />
              <span>New Budget</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <QueryBoundary
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        data={monthlySummaries}
        onRetry={refetch}
        loadingFallback={
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        }
        errorTitle="Failed to load budgets"
        empty={{
          icon: Calendar,
          title: `No budgets for ${selectedYear}`,
          description: 'Start planning your finances by creating your first budget.',
          action: { label: 'Create Budget', onClick: handleCreateClick },
        }}
      >
        {(summaries) => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.isArray(summaries) &&
              summaries.map((summary: any) => {
                const percentage =
                  summary.totalBudget > 0 ? (summary.totalSpent / summary.totalBudget) * 100 : 0;
                const isOverBudget = percentage > 100;
                const monthName = months[summary.month];

                return (
                  <div
                    key={`${summary.year}-${summary.month}`}
                    className="group relative bg-card border border-border rounded-lg p-4 hover:border-primary/50 hover:shadow-card transition-all"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                          <Link
                            to={`/budgets/${selectedYear}/${monthIndexToSlug(summary.month)}`}
                            className="stretched-link"
                          >
                            {monthName}
                          </Link>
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
                          <span className="text-muted-foreground">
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
      </QueryBoundary>
    </div>
  );
}
