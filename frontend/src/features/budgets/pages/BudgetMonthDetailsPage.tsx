import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi, categoriesApi } from '@services/api';
import { useBudgetByPeriod } from '../hooks/useBudgetByPeriod';
import { useCurrency } from '@/hooks/useCurrency';
import { extractArrayData } from '@/utils/response';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Edit2,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  CheckCircle2,
  AlertCircle,
  LayoutGrid,
  Table,
  Target,
} from 'lucide-react';
import { getBudgetProgressColor } from '../config/budgets.config';
import BudgetModal from '../components/BudgetModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { PageTitle } from '@/components/ui/PageTitle';
import { Button } from '@/components/ui/button';
import { useDeleteBudget } from '../hooks/useBudgetMutations';
import { useEntityModal } from '@/hooks/useEntityModal';

export default function BudgetMonthDetailsPage() {
  const { year, month } = useParams<{ year: string; month: string }>();
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const budgetModal = useEntityModal<any>();
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  // Set page title dynamically
  const monthDate = new Date(Number(year), Number(month));
  const monthName = format(monthDate, 'MMMM yyyy');
  useSetPageTitle(`Budgets / ${monthName}`);

  const { data: budgets, isLoading } = useBudgetByPeriod(Number(year), Number(month));

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const deleteBudget = useDeleteBudget();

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

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-muted-foreground font-medium animate-pulse">
            Loading your financial data...
          </p>
        </div>
      </div>
    );
  }

  // Calculate totals
  const totalBudget = budgets?.reduce((sum: number, b: any) => sum + Number(b.amount), 0) || 0;
  const totalSpent = budgets?.reduce((sum: number, b: any) => sum + b.spent, 0) || 0;
  const remainingTotal = totalBudget - totalSpent;
  const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // Calculate days in month
  const today = new Date();
  const currentMonth = Number(month);
  const currentYear = Number(year);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const currentDay =
    today.getMonth() === currentMonth && today.getFullYear() === currentYear ? today.getDate() : 1;
  const daysRemaining = lastDayOfMonth - currentDay + 1;
  const totalDaysInMonth = lastDayOfMonth;
  const daysElapsed = currentDay > 0 ? currentDay : 1;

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
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 p-5 text-white shadow-card-hover">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/5 blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-white/10 rounded-lg backdrop-blur-md">
                <Wallet className="h-4 w-4 text-primary-foreground/80" />
              </div>
              <span className="text-muted-foreground font-medium text-xs uppercase tracking-wide">
                Total Budgeted
              </span>
            </div>
            <div className="space-y-0.5">
              <h3 className="text-2xl font-bold tracking-tight text-white">
                {symbol()}
                {totalBudget.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </h3>
              <p className="text-muted-foreground text-xs">Allocated for this month</p>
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
          <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
            <Button
              variant={viewMode === 'card' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('card')}
              className="flex items-center gap-2"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </Button>
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
              className="flex items-center gap-2"
            >
              <Table className="h-3.5 w-3.5" />
              Table
            </Button>
          </div>
        </div>

        {budgets && budgets.length > 0 ? (
          viewMode === 'card' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {budgets.map((budget: any) => {
                const amount = Number(budget.amount) || 0;
                const spent = Number(budget.spent) || 0;
                const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                const remaining = amount - spent;
                const isOverBudget = percentage > 100;
                const needToSpend = daysRemaining > 0 ? remaining / daysRemaining : 0;

                return (
                  <div
                    key={budget.id}
                    className="group relative bg-card rounded-xl p-4 shadow-card border border-border hover:shadow-card hover:border-primary/30 transition-all duration-300"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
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
                          <p className="text-xs text-muted-foreground truncate">
                            {getCategoryName(budget.categoryId)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => budgetModal.openEdit(budget)}
                          className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                          title="Edit Budget"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(budget.id)}
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete Budget"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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

                      {/* Need to spend per day for this budget */}
                      {needToSpend > 0 && (
                        <div className="mt-2 pt-2 border-t border-border">
                          <div className="flex items-center gap-1.5">
                            <Target className="h-3 w-3 text-accent" />
                            <span className="text-[10px] text-muted-foreground font-medium">
                              Need: {symbol()}
                              {needToSpend.toFixed(2)}/day
                            </span>
                          </div>
                        </div>
                      )}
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
            <div className="bg-card rounded-xl border border-border shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted border-b border-border">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-foreground uppercase tracking-wider">
                        Progress
                      </th>
                      <th className="w-[1%] whitespace-nowrap pl-4 pr-2 py-3 text-right text-xs font-semibold text-foreground uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {budgets.map((budget: any) => {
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
                        <tr key={budget.id} className="hover:bg-muted transition-colors">
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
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
                                  <p className="text-xs text-muted-foreground">
                                    {getCategoryName(budget.categoryId)}
                                  </p>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${tagColor}`}
                                  >
                                    {tagLabel}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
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
                          </td>
                          <td className="px-4 py-4">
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
                          </td>
                          <td className="pl-4 pr-2 py-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => budgetModal.openEdit(budget)}
                                className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                                title="Edit Budget"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(budget.id)}
                                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                title="Delete Budget"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-16 bg-card rounded-2xl border border-border border-dashed">
            <div className="p-3 bg-muted rounded-full mb-3">
              <Wallet className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No budgets found</h3>
            <p className="text-muted-foreground text-xs mt-1 max-w-xs text-center">
              You haven't set up any budgets for this month yet.
            </p>
            <Button
              variant="default"
              size="sm"
              onClick={() => navigate('/budgets')}
              className="mt-4 rounded-full"
            >
              Create Budget
            </Button>
          </div>
        )}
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
