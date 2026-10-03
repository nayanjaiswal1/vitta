import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '@services/api';
import { useBudgetByPeriod } from '../hooks/useBudgetByPeriod';
import { useCurrency } from '@/hooks/useCurrency';
import { format } from 'date-fns';
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Wallet,
  CheckCircle2,
  AlertCircle,
  LayoutGrid,
  Table,
} from 'lucide-react';
import { getBudgetProgressColor, monthSlugToIndex } from '../config/budgets.config';
import BudgetModal from '../components/BudgetModal';
import { BudgetActionsDropdown } from '../components/BudgetActionsDropdown';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { PageTitle } from '@/components/ui/PageTitle';
import { Tabs } from '@components/tabs';
import {
  Table as DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  QueryBoundary,
} from '@/design-system';
import { useDeleteBudget, useDuplicateBudget } from '../hooks/useBudgetMutations';
import { useEntityModal } from '@/hooks/useEntityModal';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';

export default function BudgetMonthDetailsPage() {
  const { year, month } = useParams<{ year: string; month: string }>();
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const budgetModal = useEntityModal<any>();
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  // URL uses a month name slug (e.g. "/budgets/2026/september") instead of a
  // raw, ambiguous 0-indexed number; convert back to the index everything
  // else (Date, API calls) expects.
  const monthIndex = monthSlugToIndex(month);

  // Set page title dynamically
  const monthDate = new Date(Number(year), monthIndex);
  const monthName = format(monthDate, 'MMMM yyyy');
  useSetPageTitle(`Budgets / ${monthName}`);

  // Collapse the raw "/budgets/2026/september" URL segments into a single
  // readable "Budgets > September 2026" breadcrumb.
  const { setLabel, clearLabel } = useBreadcrumbContext();
  useEffect(() => {
    if (!year || !month) return;
    const yearPath = `/budgets/${year}`;
    const monthPath = `/budgets/${year}/${month}`;
    setLabel(yearPath, ''); // hide the intermediate "2026" crumb
    setLabel(monthPath, monthName);
    return () => {
      clearLabel(yearPath);
      clearLabel(monthPath);
    };
  }, [year, month, monthName, setLabel, clearLabel]);

  const {
    data: budgets,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useBudgetByPeriod(Number(year), monthIndex);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const deleteBudget = useDeleteBudget();
  const duplicateBudget = useDuplicateBudget();
  const handleDuplicate = (budget: { id: string }) => duplicateBudget.mutate(budget.id);

  const handleDelete = (id: string) => {
    confirm({
      title: 'Delete Budget',
      message: 'Are you sure you want to delete this budget? This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteBudget.mutateAsync(id);
      },
    });
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories?.find((c: any) => c.id === categoryId);
    return category?.name || 'General';
  };

  // Jump to this category's transactions for the month being viewed
  const handleCategoryClick = (categoryId: string) => {
    if (!categoryId) return;
    const startDate = format(new Date(Number(year), monthIndex, 1), 'yyyy-MM-dd');
    const endDate = format(new Date(Number(year), monthIndex + 1, 0), 'yyyy-MM-dd');
    navigate(`/transactions?categoryId=${categoryId}&startDate=${startDate}&endDate=${endDate}`);
  };

  // Calculate totals
  const totalBudget = budgets?.reduce((sum: number, b: any) => sum + Number(b.amount), 0) || 0;
  const totalSpent = budgets?.reduce((sum: number, b: any) => sum + b.spent, 0) || 0;
  const remainingTotal = totalBudget - totalSpent;
  const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // Calculate days in month
  const today = new Date();
  const currentMonth = monthIndex;
  const currentYear = Number(year);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const currentDay =
    today.getMonth() === currentMonth && today.getFullYear() === currentYear ? today.getDate() : 1;
  const daysRemaining = lastDayOfMonth - currentDay + 1;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Page Title with Breadcrumbs */}
      <PageTitle
        title={monthName}
        breadcrumbs={[{ label: 'Budgets', href: '/budgets' }, { label: monthName }]}
        description={`${budgets?.length || 0} budget ${budgets?.length === 1 ? 'category' : 'categories'} for this month`}
      />

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Budget Card */}
        <div className="relative overflow-hidden rounded-card bg-primary p-5 text-primary-foreground shadow-card">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-primary-foreground/10 blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-primary-foreground/10 rounded-lg backdrop-blur-md">
                <Wallet className="h-4 w-4 text-primary-foreground/80" />
              </div>
              <span className="text-primary-foreground/70 font-medium text-xs uppercase tracking-wide">
                Total Budgeted
              </span>
            </div>
            <div className="space-y-0.5">
              <h3 className="text-2xl font-bold tracking-tight text-primary-foreground">
                {symbol()}
                {totalBudget.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </h3>
              <p className="text-primary-foreground/70 text-xs">Allocated for this month</p>
            </div>
          </div>
        </div>

        {/* Total Spent Card */}
        <div className="relative overflow-hidden rounded-xl bg-card p-5 shadow-card border border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-warning/10 rounded-lg">
                <TrendingDown className="h-4 w-4 text-warning" />
              </div>
              <span className="text-muted-foreground font-medium text-xs uppercase tracking-wide">
                Total Spent
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${overallPercentage > 100 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}
            >
              {overallPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="space-y-0.5">
            <h3 className="text-2xl font-bold text-foreground tracking-tight">
              {symbol()}
              {totalSpent.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h3>
            <div className="w-full bg-muted rounded-full h-1 mt-3 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${overallPercentage > 100 ? 'bg-destructive' : 'bg-warning'}`}
                style={{ width: `${Math.min(overallPercentage, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Remaining Card */}
        <div className="relative overflow-hidden rounded-xl bg-card p-5 shadow-card border border-border">
          <div className="flex items-center gap-2 mb-3">
            <div
              className={`p-1.5 rounded-lg ${remainingTotal < 0 ? 'bg-destructive/10' : 'bg-success/10'}`}
            >
              <TrendingUp
                className={`h-4 w-4 ${remainingTotal < 0 ? 'text-destructive' : 'text-success'}`}
              />
            </div>
            <span className="text-muted-foreground font-medium text-xs uppercase tracking-wide">
              Remaining
            </span>
          </div>
          <div className="space-y-0.5">
            <h3
              className={`text-2xl font-bold tracking-tight ${remainingTotal < 0 ? 'text-destructive' : 'text-success'}`}
            >
              {symbol()}
              {Math.abs(remainingTotal).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h3>
            <p className="text-muted-foreground text-xs">
              {remainingTotal < 0 ? 'Over budget' : 'Available'}
            </p>
          </div>
        </div>
      </div>

      {/* Budgets List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-semibold text-foreground">Budget Categories</h2>
          <Tabs
            tabs={[
              { id: 'card', label: 'Grid', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { id: 'table', label: 'Table', icon: <Table className="h-3.5 w-3.5" /> },
            ]}
            activeTab={viewMode}
            onTabChange={(id) => setViewMode(id as 'card' | 'table')}
            variant="pills"
          />
        </div>

        <QueryBoundary
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          data={budgets}
          onRetry={refetch}
          loadingVariant="skeleton"
          errorTitle="Failed to load budgets"
          empty={{
            icon: Wallet,
            title: 'No budgets found',
            description: "You haven't set up any budgets for this month yet.",
            action: { label: 'Create Budget', onClick: () => navigate('/budgets') },
          }}
        >
          {(list) =>
            viewMode === 'card' ? (
              <div
                key="card"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-in fade-in slide-in-from-bottom-1 duration-300"
              >
                {list.map((budget: any) => {
                  const amount = Number(budget.amount) || 0;
                  const spent = Number(budget.spent) || 0;
                  const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                  const remaining = amount - spent;
                  const isOverBudget = percentage > 100;

                  return (
                    <div
                      key={budget.id}
                      className="group relative bg-card rounded-xl p-4 shadow-card border border-border hover:shadow-card hover:border-primary/30 transition-all duration-300"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <button
                          type="button"
                          onClick={() => handleCategoryClick(budget.categoryId)}
                          className="flex items-center gap-3 min-w-0 text-left"
                        >
                          <div
                            className={`p-2 rounded-lg ${isOverBudget ? 'bg-destructive/10' : 'bg-primary/10'}`}
                          >
                            <DynamicIcon
                              name={budget.category?.icon || 'PieChart'}
                              className={`h-5 w-5 ${isOverBudget ? 'text-destructive' : 'text-primary'}`}
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                              {budget.name}
                            </h3>
                            <p className="text-xs text-muted-foreground truncate hover:text-primary hover:underline">
                              {getCategoryName(budget.categoryId)}
                            </p>
                          </div>
                        </button>

                        <div className="group-reveal">
                          <BudgetActionsDropdown
                            budget={budget}
                            onEdit={() => budgetModal.openEdit(budget)}
                            onDelete={handleDelete}
                            onDuplicate={handleDuplicate}
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-[10px] text-muted-foreground font-medium mb-0.5 uppercase">
                              Spent
                            </p>
                            <p className="text-base font-bold text-foreground">
                              {symbol()}
                              {spent.toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-muted-foreground font-medium mb-0.5 uppercase">
                              Limit
                            </p>
                            <p className="text-sm font-semibold text-muted-foreground">
                              {symbol()}
                              {amount.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getBudgetProgressColor(percentage)}`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <div className="flex items-center gap-1">
                            {isOverBudget ? (
                              <AlertCircle className="h-3 w-3 text-destructive" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3 text-success" />
                            )}
                            <span
                              className={`text-[10px] font-medium ${isOverBudget ? 'text-destructive' : 'text-success'}`}
                            >
                              {isOverBudget ? 'Over' : 'Good'}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-muted-foreground">
                            {percentage.toFixed(0)}%
                          </span>
                        </div>
                      </div>

                      {budget.alertThreshold && (
                        <div className="mt-3 pt-2 border-t border-border flex items-center gap-1.5">
                          <AlertTriangle className="h-3 w-3 text-warning" />
                          <span className="text-[10px] text-muted-foreground font-medium">
                            Alert: {budget.alertThreshold}%
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Table View */
              <div
                key="table"
                className="bg-card rounded-xl border border-border shadow-card overflow-hidden animate-in fade-in slide-in-from-bottom-1 duration-300"
              >
                <div className="overflow-x-auto">
                  <DataTable compact className="w-full">
                    <TableHeader className="bg-muted border-b border-border">
                      <TableRow>
                        <TableHead className="px-4 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                          Category
                        </TableHead>
                        <TableHead className="px-4 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                          Amount
                        </TableHead>
                        <TableHead className="px-4 py-3 text-center text-xs font-semibold text-foreground uppercase tracking-wider">
                          Progress
                        </TableHead>
                        <TableHead className="w-[1%] whitespace-nowrap pl-4 pr-2 py-3 text-right text-xs font-semibold text-foreground uppercase tracking-wider">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-border">
                      {list.map((budget: any) => {
                        const amount = Number(budget.amount) || 0;
                        const spent = Number(budget.spent) || 0;
                        const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                        const remaining = amount - spent;
                        const isOverBudget = percentage > 100;

                        // Determine tag color based on name keywords
                        let tagColor = 'bg-muted text-foreground';
                        let tagLabel = 'Other';
                        const nameLower = budget.name.toLowerCase();

                        if (
                          nameLower.includes('need') ||
                          nameLower.includes('essential') ||
                          nameLower.includes('rent') ||
                          nameLower.includes('food') ||
                          nameLower.includes('utilities') ||
                          nameLower.includes('groceries')
                        ) {
                          tagColor =
                            'bg-destructive/10 text-destructive border border-destructive/20';
                          tagLabel = 'Need';
                        } else if (
                          nameLower.includes('want') ||
                          nameLower.includes('entertainment') ||
                          nameLower.includes('shopping') ||
                          nameLower.includes('dining')
                        ) {
                          tagColor = 'bg-primary/10 text-primary border border-primary/20';
                          tagLabel = 'Want';
                        } else if (
                          nameLower.includes('saving') ||
                          nameLower.includes('investment') ||
                          nameLower.includes('emergency')
                        ) {
                          tagColor = 'bg-success/10 text-success border border-success/20';
                          tagLabel = 'Savings';
                        }

                        return (
                          <TableRow key={budget.id} className="hover:bg-muted transition-colors">
                            <TableCell className="px-4 py-4">
                              <button
                                type="button"
                                onClick={() => handleCategoryClick(budget.categoryId)}
                                className="flex items-center gap-3 text-left"
                              >
                                <div
                                  className={`p-2 rounded-lg ${isOverBudget ? 'bg-destructive/10' : 'bg-primary/10'}`}
                                >
                                  <DynamicIcon
                                    name={budget.category?.icon || 'PieChart'}
                                    className={`h-4 w-4 ${isOverBudget ? 'text-destructive' : 'text-primary'}`}
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground mb-1">
                                    {budget.name}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs text-muted-foreground hover:text-primary hover:underline">
                                      {getCategoryName(budget.categoryId)}
                                    </p>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${tagColor}`}
                                    >
                                      {tagLabel}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            </TableCell>
                            <TableCell className="px-4 py-4">
                              <div className="text-sm font-semibold text-foreground">
                                {symbol()}
                                {spent.toLocaleString()} / {symbol()}
                                {amount.toLocaleString()}
                              </div>
                              <div
                                className={`text-xs font-medium mt-0.5 ${remaining < 0 ? 'text-destructive' : 'text-success'}`}
                              >
                                {remaining < 0 ? 'Over by ' : 'Left: '}
                                {symbol()}
                                {Math.abs(remaining).toLocaleString()}
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-4">
                              <div className="flex flex-col items-center gap-2">
                                <div className="w-full max-w-[120px] h-2 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${getBudgetProgressColor(percentage)}`}
                                    style={{ width: `${Math.min(percentage, 100)}%` }}
                                  />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {isOverBudget ? (
                                    <>
                                      <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                                      <span className="text-xs font-semibold text-destructive">
                                        {percentage.toFixed(0)}%
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                                      <span className="text-xs font-semibold text-foreground">
                                        {percentage.toFixed(0)}%
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="pl-4 pr-2 py-4 whitespace-nowrap">
                              <div className="flex items-center justify-end">
                                <BudgetActionsDropdown
                                  budget={budget}
                                  onEdit={() => budgetModal.openEdit(budget)}
                                  onDelete={handleDelete}
                                  onDuplicate={handleDuplicate}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </DataTable>
                </div>
              </div>
            )
          }
        </QueryBoundary>
      </div>

      <BudgetModal
        isOpen={budgetModal.open}
        budget={budgetModal.entity}
        onClose={budgetModal.close}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
