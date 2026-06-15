import { useState, useMemo, useCallback } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useQuery } from '@tanstack/react-query';
import {
  accountsApi,
  transactionsApi,
  budgetsApi,
  investmentsApi,
  groupsApi,
  analyticsApi,
  exportApi,
} from '@services/api';
import { dashboardApi } from '@services/dashboard.api';
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { getWidgetDefinition } from '../config/widgetRegistry';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { extractArrayData } from '@/utils/response';
import type { ExportFormat } from '@/types/common.types';
import type { Account } from '@/types/entities';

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
import { StatCards } from '../components/StatCards';
import { RecentTransactionsWidget } from '../components/RecentTransactionsWidget';
import { BudgetProgressWidget } from '../components/BudgetProgressWidget';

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
  const { visibleWidgets, isDragging, handleDragStart, handleDragEnd, handleDragCancel } =
    useDashboardLayout();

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

  // Data queries
  const { data: accounts } = useQuery({
    queryKey: queryKeys.accounts.list(),
    queryFn: () => accountsApi.getAll(),
  });

  const startDate = format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');

  const { data: stats } = useQuery({
    queryKey: queryKeys.transactions.stats(startDate, endDate),
    queryFn: () => transactionsApi.getStats(startDate, endDate),
  });

  const { data: recentTransactions } = useQuery({
    queryKey: queryKeys.dashboard.recentTransactions(5),
    queryFn: () => transactionsApi.getAll({ limit: 5 }),
  });

  const { data: budgets } = useQuery({
    queryKey: queryKeys.budgets.list(),
    queryFn: () => budgetsApi.getAll(),
  });

  const { data: portfolio } = useQuery({
    queryKey: queryKeys.dashboard.portfolio(),
    queryFn: investmentsApi.getPortfolio,
  });

  const { data: netWorth } = useNetWorth();

  const handleExport = async (exportFormat: ExportFormat) => {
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
  const { data: categoryStats } = useCategoryStats({ startDate, endDate });

  const { data: bills } = useQuery({
    queryKey: queryKeys.dashboard.bills(),
    queryFn: () => dashboardApi.getBills(),
  });

  const { data: goals } = useQuery({
    queryKey: queryKeys.dashboard.goals(),
    queryFn: () => dashboardApi.getGoals(),
  });

  const { data: cashFlow } = useCashFlow({ period: 'month' });

  // Prepare widget data (memoized to prevent unnecessary recalculations)
  const widgetData = useMemo(
    () => ({
      accounts: extractArrayData<Account>(accounts),
      stats: stats || {},
      transactions: recentTransactions || [],
      budgets: budgets || [],
      portfolio: portfolio || {},
      netWorth: netWorth?.trends || [],
      categoryStats: categoryStats || [],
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
        return null;
    }
  };

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12 ? 'Good morning' : currentHour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-background p-6 border border-primary/10 shadow-card">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1">
              {greeting}, <span className="text-gradient">{user?.firstName ?? 'there'}</span>
            </h1>
            <p className="text-muted-foreground text-sm max-w-2xl">
              Here's your financial overview for {format(new Date(), 'MMMM yyyy')}. You're on track
              with your budget goals this month.
            </p>
          </div>
          <div className="flex gap-3">
            <DashboardCustomizer
              isCustomizing={modal.isCustomizing}
              onToggleCustomizing={() =>
                setModal((prev) => ({ ...prev, isCustomizing: !prev.isCustomizing }))
              }
            />
          </div>
        </div>

        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl opacity-50 pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl opacity-50 pointer-events-none" />
      </div>

      {/* Customizable Widget Grid */}
      {modal.isCustomizing ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={visibleWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
            <div
              className={`grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 ${
                isDragging ? 'cursor-grabbing' : ''
              }`}
            >
              {visibleWidgets.map((widget) => (
                <div key={widget.id} className="h-full">
                  <WidgetWrapper
                    widget={widget}
                    isCustomizing={modal.isCustomizing}
                    onRemove={() => handleRemoveWidget(widget.id)}
                    onConfigure={() => setModal((prev) => ({ ...prev, configWidget: widget }))}
                    onToggleVisibility={() => handleToggleVisibility(widget.id)}
                  >
                    {renderWidget(widget)}
                  </WidgetWrapper>
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {visibleWidgets.map((widget) => (
            <div key={widget.id} className="h-full">
              <WidgetWrapper
                widget={widget}
                isCustomizing={modal.isCustomizing}
                onRemove={() => handleRemoveWidget(widget.id)}
                onConfigure={() => setModal((prev) => ({ ...prev, configWidget: widget }))}
                onToggleVisibility={() => handleToggleVisibility(widget.id)}
              >
                {renderWidget(widget)}
              </WidgetWrapper>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {visibleWidgets.length === 0 && (
        <div className="text-center py-24 bg-card/50 backdrop-blur-sm rounded-3xl border border-dashed border-border">
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
            <Wallet className="relative h-20 w-20 text-primary mx-auto animate-float" />
          </div>
          <h3 className="text-2xl font-bold text-foreground mb-3">Your Dashboard is Empty</h3>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto text-lg">
            Customize your dashboard to see the metrics that matter most to you.
          </p>
          <Button
            variant="default"
            onClick={() => setModal((prev) => ({ ...prev, isCustomizing: true }))}
            className="btn-primary px-8 py-3 text-base shadow-card-hover hover:shadow-primary/25"
          >
            Add Widgets
          </Button>
        </div>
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
