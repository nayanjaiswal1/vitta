import { useState, useMemo, useCallback } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useQuery } from '@tanstack/react-query';
import { accountsApi, transactionsApi, budgetsApi, investmentsApi, exportApi } from '@services/api';
import { dashboardApi } from '@services/dashboard.api';
import { Wallet } from 'lucide-react';
import { Button, EmptyState } from '@/design-system';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { downloadFile } from '@utils/download.utils';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { queryKeys } from '@/lib/queryKeys';

// Hooks
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { useDashboardLayout } from '../hooks/useDashboardLayout';
import { useNetWorth } from '../../analytics/hooks/useNetWorth';
import { useCashFlow } from '../../analytics/hooks/useCashFlow';
import { useCategoryStats } from '../../analytics/hooks/useCategoryStats';

// Components
import { DashboardCustomizer } from '../components/DashboardCustomizer';
import { WidgetWrapper } from '../components/WidgetWrapper';
import { WidgetConfigModal } from '../components/WidgetConfigModal';
import { getSizeClass, getWidgetDefinition } from '../config/widgetRegistry';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { extractArrayData } from '@/utils/response';
import type { ExportFormat } from '@/types/common.types';
import type { Account } from '@/types/entities';
import type { CategoryStat } from '@/types/api.types';

// Widget Components
import { AccountBalancesWidget } from '../components/widgets/AccountBalancesWidget';
import { TopSpendingWidget } from '../components/widgets/TopSpendingWidget';
import { SavingsRateWidget } from '../components/widgets/SavingsRateWidget';
import { FinancialHealthWidget } from '../components/widgets/FinancialHealthWidget';
import { UpcomingBillsWidget } from '../components/widgets/UpcomingBillsWidget';
import { InvestmentPerformanceWidget } from '../components/widgets/InvestmentPerformanceWidget';
import { GoalProgressWidget } from '../components/widgets/GoalProgressWidget';
import { CashFlowWidget } from '../components/widgets/CashFlowWidget';
import { NetWorthTrackerWidget } from '../components/widgets/NetWorthTrackerWidget';
import { RecentTransactionsWidget } from '../components/RecentTransactionsWidget';
import { BudgetProgressWidget } from '../components/BudgetProgressWidget';
import { toDate } from '../../salary-flow/month';
import {
  SalaryFlowHeaderWidget,
  SalaryFlowPicker,
  useDashboardMonth,
  useSalaryFlowStatus,
} from '../../salary-flow/widgets/SalaryFlowWidgets';

// Types with no renderer below (they drew empty cards) or already shown by Salary Flow above.
const HIDDEN_WIDGET_TYPES = new Set([
  'total-balance',
  'income-expense',
  'spending-by-category',
  'monthly-trend',
  'investments-summary',
  'recent-transactions',
  'savings-rate',
  'top-spending',
  'budget-overview',
  // The sticky month/account bar replaced it.
  'salary-header',
  // The diagram already shows these: totals, per-account transfers and the invested amount.
  'salary-stats',
  'salary-transfers',
  'salary-investments',
]);

interface ModalState {
  isCustomizing: boolean;
  configWidget: WidgetConfig | null;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [modal, setModal] = useState<ModalState>({
    isCustomizing: false,
    configWidget: null,
  });

  const { removeWidget, toggleWidgetVisibility } = useWidgetPreferences();
  const layout = useDashboardLayout();
  const { isDragging, handleDragStart, handleDragEnd, handleDragCancel } = layout;
  const visibleWidgets = useMemo(
    () =>
      layout.visibleWidgets.filter(
        (w, i, all) =>
          getWidgetDefinition(w.type) &&
          !HIDDEN_WIDGET_TYPES.has(w.type) &&
          // Saved layouts that already hold a type twice show it once.
          all.findIndex((x) => x.type === w.type) === i,
      ),
    [layout.visibleWidgets],
  );

  // Salary Flow widgets draw nothing until a salary account has data, which used to leave blank
  // cells and gaps in the grid. Outside customize mode they wait; one status card (loading /
  // error / no salary account) stands in for all of them.
  const salaryStatus = useSalaryFlowStatus();
  const isSalary = (type: string) => type.startsWith('salary-');
  const salaryWaiting = salaryStatus !== 'ready' && visibleWidgets.some((w) => isSalary(w.type));
  const gridWidgets = useMemo(
    () =>
      salaryStatus === 'ready' || modal.isCustomizing
        ? visibleWidgets
        : visibleWidgets.filter((w) => !isSalary(w.type)),
    [visibleWidgets, salaryStatus, modal.isCustomizing],
  );

  // Only enable drag sensors when in customizing mode
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const handleRemoveWidget = useCallback(
    (widgetId: string) => {
      const widget = visibleWidgets.find((w) => w.id === widgetId);
      removeWidget(widgetId);
      const widgetDef = widget ? getWidgetDefinition(widget.type) : null;
      toast.success(widgetDef ? `${widgetDef.name} removed from dashboard` : 'Widget removed');
    },
    [visibleWidgets, removeWidget],
  );

  const handleToggleVisibility = useCallback(
    (widgetId: string) => {
      const widget = visibleWidgets.find((w) => w.id === widgetId);
      toggleWidgetVisibility(widgetId);
      const widgetDef = widget ? getWidgetDefinition(widget.type) : null;
      const action = widget?.visible ? 'hidden' : 'shown';
      if (widgetDef) {
        toast.success(`${widgetDef.name} ${action}`);
      }
    },
    [visibleWidgets, toggleWidgetVisibility],
  );

  // Fetch only what a visible widget reads; an unused widget costs no request.
  const shown = useMemo(() => new Set(visibleWidgets.map((w) => w.type)), [visibleWidgets]);
  const needs = (...types: string[]) => types.some((t) => shown.has(t));

  // Data queries
  const { data: accounts } = useQuery({
    queryKey: queryKeys.accounts.list(),
    queryFn: () => accountsApi.getAll(),
    enabled: needs('account-balances'),
  });

  // The sticky month filter drives every month-based widget below it.
  const month = useDashboardMonth();
  const startDate = format(startOfMonth(toDate(month)), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(toDate(month)), 'yyyy-MM-dd');

  const { data: stats } = useQuery({
    queryKey: queryKeys.transactions.stats(startDate, endDate),
    queryFn: () => transactionsApi.getStats(startDate, endDate),
    enabled: needs('savings-rate', 'financial-health'),
  });

  const { data: recentTransactions } = useQuery({
    queryKey: [...queryKeys.dashboard.recentTransactions(5), startDate, endDate],
    queryFn: () => transactionsApi.getAll({ limit: 5, startDate, endDate }),
    enabled: needs('recent-transactions'),
  });

  const { data: budgets } = useQuery({
    queryKey: queryKeys.budgets.list(),
    queryFn: () => budgetsApi.getAll(),
    enabled: needs('budget-overview'),
  });

  const { data: portfolio } = useQuery({
    queryKey: queryKeys.dashboard.portfolio(),
    queryFn: investmentsApi.getPortfolio,
    enabled: needs('investment-performance'),
  });

  const { data: netWorth } = useNetWorth({ enabled: needs('net-worth') });

  const _handleExport = async (exportFormat: ExportFormat) => {
    try {
      const startDate = format(startOfMonth(new Date()), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');

      const exportFilters = {
        startDate,
        endDate,
        includeCharts: exportFormat === 'pdf',
      };

      let response;
      if (exportFormat === 'pdf') {
        response = await exportApi.exportAnalyticsPDF(exportFilters);
      }

      if (response) {
        downloadFile(
          response as any,
          `dashboard_report_${new Date().toISOString().split('T')[0]}.pdf`,
          'application/pdf',
        );

        toast.success('Dashboard report exported successfully!');
      }
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error(error.message || 'Failed to export dashboard report');
    }
  };

  // Fetch dashboard widget data
  const { data: categoryStats } = useCategoryStats(
    { startDate, endDate },
    { enabled: needs('top-spending') },
  );

  const { data: bills } = useQuery({
    queryKey: queryKeys.dashboard.bills(),
    queryFn: () => dashboardApi.getBills(),
    enabled: needs('upcoming-bills'),
  });

  const { data: goals } = useQuery({
    queryKey: queryKeys.dashboard.goals(),
    queryFn: () => dashboardApi.getGoals(),
    enabled: needs('goal-progress'),
  });

  const { data: cashFlow } = useCashFlow(
    { period: 'month', startDate, endDate },
    { enabled: needs('cash-flow') },
  );

  // Prepare widget data (memoized to prevent unnecessary recalculations)
  const widgetData = useMemo(
    () => ({
      accounts: extractArrayData<Account>(accounts),
      stats: stats || {},
      transactions: recentTransactions || [],
      budgets: budgets || [],
      portfolio: portfolio || {},
      netWorth: netWorth?.trends || [],
      categoryStats:
        (categoryStats as { categories?: CategoryStat[] } | undefined)?.categories ?? [],
      healthMetrics: {
        score: 75,
        savingsRate: stats?.income
          ? ((Number(stats.savings) || 0) / Number(stats.income)) * 100
          : 0,
        debtToIncomeRatio: 20,
        emergencyFundMonths: 3.5,
        budgetAdherence: 85,
      },
      bills: bills || [],
      goals: goals || [],
      cashFlow: cashFlow || [],
    }),
    [
      accounts,
      stats,
      recentTransactions,
      budgets,
      portfolio,
      netWorth,
      categoryStats,
      bills,
      goals,
      cashFlow,
    ],
  );

  // Render widget based on type
  const renderWidget = (widget: WidgetConfig) => {
    const definition = getWidgetDefinition(widget.type);
    if (!definition) return null;

    const props = {
      config: widget.config,
    };

    switch (widget.type) {
      case 'account-balances':
        return <AccountBalancesWidget accounts={widgetData.accounts} {...props} />;
      case 'top-spending':
        return <TopSpendingWidget data={widgetData.categoryStats} {...props} />;
      case 'savings-rate':
        return (
          <SavingsRateWidget
            income={widgetData.stats.income}
            expenses={widgetData.stats.expense}
            savings={widgetData.stats.savings}
            {...props}
          />
        );
      case 'financial-health':
        return <FinancialHealthWidget metrics={widgetData.healthMetrics} {...props} />;
      case 'upcoming-bills':
        return <UpcomingBillsWidget bills={widgetData.bills} {...props} />;
      case 'investment-performance':
        return <InvestmentPerformanceWidget data={widgetData.portfolio} {...props} />;
      case 'goal-progress':
        return <GoalProgressWidget goals={widgetData.goals} {...props} />;
      case 'cash-flow':
        return <CashFlowWidget data={widgetData.cashFlow} {...props} />;
      case 'net-worth':
        return <NetWorthTrackerWidget data={widgetData.netWorth} {...props} />;
      case 'recent-transactions':
        return (
          <RecentTransactionsWidget
            transactions={widgetData.transactions}
            onViewAll={() => navigate('/transactions')}
          />
        );
      case 'budget-overview':
        return (
          <BudgetProgressWidget
            budgets={widgetData.budgets}
            onViewAll={() => navigate('/budgets')}
          />
        );
      default:
        return definition.selfContained ? <definition.component config={widget.config} /> : null;
    }
  };

  const renderContent = (widget: WidgetConfig) =>
    modal.isCustomizing && isSalary(widget.type) && salaryStatus !== 'ready' ? (
      <p className="flex min-h-24 items-center justify-center p-4 text-center text-sm text-muted-foreground">
        Appears once a salary account has data
      </p>
    ) : (
      renderWidget(widget)
    );

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12 ? 'Good morning' : currentHour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-4 pb-4">
      {/* Hero Section */}
      <div className="rounded-card border border-border bg-card px-4 py-3 shadow-card">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="mb-1">
              {greeting}, {user?.firstName ?? 'there'}
            </h1>
            <p className="text-muted-foreground text-sm max-w-2xl">
              Here's your financial overview for {format(toDate(month), 'MMMM yyyy')}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DashboardCustomizer
              isCustomizing={modal.isCustomizing}
              onToggleCustomizing={() =>
                setModal((prev) => ({ ...prev, isCustomizing: !prev.isCustomizing }))
              }
            />
          </div>
        </div>
      </div>

      {/* Sticky filter: everything below follows this month. */}
      <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-card/95 px-3 py-2 shadow-card backdrop-blur">
        <SalaryFlowPicker />
        <span className="text-xs text-muted-foreground">
          Showing {format(toDate(month), 'MMMM yyyy')}
        </span>
      </div>

      {salaryWaiting && !modal.isCustomizing && (
        <div className="min-w-0 rounded-card border border-border bg-card p-4 shadow-card">
          <SalaryFlowHeaderWidget />
        </div>
      )}

      {/* Customizable Widget Grid */}
      {modal.isCustomizing ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={gridWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
            <div
              className={`grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 ${
                isDragging ? 'cursor-grabbing' : ''
              }`}
            >
              {gridWidgets.map((widget) => (
                <div key={widget.id} className={`h-full min-w-0 ${getSizeClass(widget.size)}`}>
                  <WidgetWrapper
                    widget={widget}
                    isCustomizing={modal.isCustomizing}
                    onRemove={() => handleRemoveWidget(widget.id)}
                    onConfigure={() => setModal((prev) => ({ ...prev, configWidget: widget }))}
                    onToggleVisibility={() => handleToggleVisibility(widget.id)}
                  >
                    {renderContent(widget)}
                  </WidgetWrapper>
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {gridWidgets.map((widget) => (
            <div key={widget.id} className={`h-full min-w-0 ${getSizeClass(widget.size)}`}>
              <WidgetWrapper
                widget={widget}
                isCustomizing={modal.isCustomizing}
                onRemove={() => handleRemoveWidget(widget.id)}
                onConfigure={() => setModal((prev) => ({ ...prev, configWidget: widget }))}
                onToggleVisibility={() => handleToggleVisibility(widget.id)}
              >
                {renderContent(widget)}
              </WidgetWrapper>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {gridWidgets.length === 0 && !salaryWaiting && (
        <EmptyState
          icon={Wallet}
          title="Your dashboard is empty"
          description="Add widgets to see the metrics that matter most to you."
          className="rounded-card border border-dashed border-border"
          action={{
            label: 'Add widgets',
            onClick: () => setModal((prev) => ({ ...prev, isCustomizing: true })),
          }}
        />
      )}

      {/* Widget Config Modal */}
      <WidgetConfigModal
        widget={modal.configWidget}
        isOpen={!!modal.configWidget}
        onClose={() => setModal((prev) => ({ ...prev, configWidget: null }))}
      />
    </div>
  );
}
