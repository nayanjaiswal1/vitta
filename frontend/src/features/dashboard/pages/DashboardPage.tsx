import { useState, useMemo, useCallback, type ReactNode } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { accountsApi, budgetsApi, investmentsApi } from '@services/api';
import { dashboardApi } from '@services/dashboard.api';
import { Wallet } from 'lucide-react';
import { EmptyState, QueryBoundary, Skeleton } from '@/design-system';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { queryKeys } from '@/lib/queryKeys';

// Hooks
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { useDashboardLayout } from '../hooks/useDashboardLayout';
import { useNetWorth } from '../../analytics/hooks/useNetWorth';
import { useCashFlow } from '../../analytics/hooks/useCashFlow';

// Components
import { DashboardCustomizer } from '../components/DashboardCustomizer';
import { WidgetWrapper } from '../components/WidgetWrapper';
import { WidgetConfigModal } from '../components/WidgetConfigModal';
import { getSizeClass, getWidgetDefinition } from '../config/widgetRegistry';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { extractArrayData } from '@/utils/response';
import type { Account } from '@/types/entities';

// Widget Components
import { AccountBalancesWidget } from '../components/widgets/AccountBalancesWidget';
import { UpcomingBillsWidget } from '../components/widgets/UpcomingBillsWidget';
import { InvestmentPerformanceWidget } from '../components/widgets/InvestmentPerformanceWidget';
import { CashFlowWidget } from '../components/widgets/CashFlowWidget';
import { NetWorthTrackerWidget } from '../components/widgets/NetWorthTrackerWidget';
import { BudgetProgressWidget } from '../components/BudgetProgressWidget';
import { toDate } from '../../salary-flow/month';
import {
  SalaryFlowHeaderWidget,
  SalaryFlowPicker,
  useDashboardMonth,
  useSalaryFlowStatus,
} from '../../salary-flow/widgets/SalaryFlowWidgets';

interface ModalState {
  isCustomizing: boolean;
  configWidget: WidgetConfig | null;
}

const isSalary = (type: string) => type.startsWith('salary-');

/** Loading and failure must never look like a zero balance, so nothing draws without data. */
function WidgetData<T>({
  query,
  name,
  children,
}: {
  query: UseQueryResult<T>;
  name: string;
  children: (data: NonNullable<T>) => ReactNode;
}) {
  return (
    <QueryBoundary
      isLoading={query.isLoading}
      isError={query.isError}
      data={query.data}
      onRetry={() => query.refetch()}
      isEmpty={() => false}
      showRefetchIndicator={false}
      errorTitle={`Couldn't load ${name.toLowerCase()}`}
      errorDescription="Check your connection and try again."
      loadingFallback={
        <div className="space-y-3 p-4" role="status" aria-label={`Loading ${name.toLowerCase()}`}>
          <Skeleton width="33%" height="1.25rem" />
          <Skeleton width="50%" height="2rem" />
          <Skeleton height="8rem" />
        </div>
      }
    >
      {children}
    </QueryBoundary>
  );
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
  // Customize mode also lists hidden widgets, so they can be shown again.
  const shownWidgets = modal.isCustomizing ? layout.widgets : layout.visibleWidgets;
  const widgets = useMemo(
    () =>
      shownWidgets.filter(
        (w, i, all) =>
          getWidgetDefinition(w.type) &&
          // Saved layouts that already hold a type twice show it once.
          all.findIndex((x) => x.type === w.type) === i,
      ),
    [shownWidgets],
  );

  // Salary Flow widgets draw nothing until a salary account has data, which used to leave blank
  // cells and gaps in the grid. Outside customize mode they wait; one status card (loading /
  // error / no salary account) stands in for all of them.
  const salaryStatus = useSalaryFlowStatus();
  const salaryWaiting = salaryStatus !== 'ready' && widgets.some((w) => isSalary(w.type));
  const gridWidgets = useMemo(
    () =>
      salaryStatus === 'ready' || modal.isCustomizing
        ? widgets
        : widgets.filter((w) => !isSalary(w.type)),
    [widgets, salaryStatus, modal.isCustomizing],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleRemoveWidget = useCallback(
    (widgetId: string) => {
      const widget = widgets.find((w) => w.id === widgetId);
      removeWidget(widgetId);
      const widgetDef = widget ? getWidgetDefinition(widget.type) : null;
      toast.success(widgetDef ? `${widgetDef.name} removed from dashboard` : 'Widget removed');
    },
    [widgets, removeWidget],
  );

  const handleToggleVisibility = useCallback(
    (widgetId: string) => {
      const widget = widgets.find((w) => w.id === widgetId);
      toggleWidgetVisibility(widgetId);
      const widgetDef = widget ? getWidgetDefinition(widget.type) : null;
      const action = widget?.visible ? 'hidden' : 'shown';
      if (widgetDef) {
        toast.success(`${widgetDef.name} ${action}`);
      }
    },
    [widgets, toggleWidgetVisibility],
  );

  // Fetch only what a widget on screen reads; an unused widget costs no request.
  const shown = useMemo(() => new Set(widgets.map((w) => w.type)), [widgets]);

  // The sticky month filter drives every month-based widget below it.
  const month = useDashboardMonth();
  const startDate = format(startOfMonth(toDate(month)), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(toDate(month)), 'yyyy-MM-dd');

  const accounts = useQuery({
    queryKey: queryKeys.accounts.list(),
    queryFn: () => accountsApi.getAll(),
    enabled: shown.has('account-balances'),
  });
  const budgets = useQuery({
    queryKey: queryKeys.budgets.list(),
    queryFn: () => budgetsApi.getAll(),
    enabled: shown.has('goal-progress'),
  });
  const portfolio = useQuery({
    queryKey: queryKeys.dashboard.portfolio(),
    queryFn: investmentsApi.getPortfolio,
    enabled: shown.has('investment-performance'),
  });
  const bills = useQuery({
    queryKey: queryKeys.dashboard.bills(),
    queryFn: () => dashboardApi.getBills(),
    enabled: shown.has('upcoming-bills'),
  });
  const netWorth = useNetWorth({ enabled: shown.has('net-worth') });
  const cashFlow = useCashFlow(
    { period: 'month', startDate, endDate },
    { enabled: shown.has('cash-flow') },
  );

  const renderWidget = (widget: WidgetConfig) => {
    const definition = getWidgetDefinition(widget.type);
    if (!definition) return null;
    const { name } = definition;
    const config = widget.config;

    switch (widget.type) {
      case 'account-balances':
        return (
          <WidgetData query={accounts} name={name}>
            {(data) => (
              <AccountBalancesWidget accounts={extractArrayData<Account>(data)} config={config} />
            )}
          </WidgetData>
        );
      case 'upcoming-bills':
        return (
          <WidgetData query={bills} name={name}>
            {(data) => <UpcomingBillsWidget bills={data} config={config} />}
          </WidgetData>
        );
      case 'investment-performance':
        return (
          <WidgetData query={portfolio} name={name}>
            {(data) => <InvestmentPerformanceWidget data={data} config={config} />}
          </WidgetData>
        );
      case 'goal-progress':
        return (
          <WidgetData query={budgets} name={name}>
            {(data) => (
              <BudgetProgressWidget
                budgets={extractArrayData(data)}
                onViewAll={() => navigate('/budgets')}
                config={config}
              />
            )}
          </WidgetData>
        );
      case 'cash-flow':
        return (
          <WidgetData query={cashFlow} name={name}>
            {(data) => <CashFlowWidget data={data} config={config} />}
          </WidgetData>
        );
      case 'net-worth':
        return (
          <WidgetData query={netWorth} name={name}>
            {(data) => <NetWorthTrackerWidget data={data.trends} config={config} />}
          </WidgetData>
        );
      default:
        return definition.selfContained ? <definition.component config={config} /> : null;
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

  const grid = (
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
  );

  return (
    <div className="space-y-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>
          {greeting}, {user?.firstName ?? 'there'}
        </h1>
        <DashboardCustomizer
          isCustomizing={modal.isCustomizing}
          onToggleCustomizing={() =>
            setModal((prev) => ({ ...prev, isCustomizing: !prev.isCustomizing }))
          }
        />
      </div>

      {/* Everything below follows this month. It sticks flush under the header (the negative
          offsets cancel <main>'s padding); on phones it scrolls away to leave room for content. */}
      <div className="z-20 rounded-card border border-border bg-card px-3 py-2 shadow-card sm:sticky sm:-top-6 lg:-top-8">
        <SalaryFlowPicker />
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
            {grid}
          </SortableContext>
        </DndContext>
      ) : (
        grid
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

      {/* Keyed by widget: the form reads its starting values once, when it mounts. */}
      <WidgetConfigModal
        key={modal.configWidget?.id ?? 'closed'}
        widget={modal.configWidget}
        isOpen={!!modal.configWidget}
        onClose={() => setModal((prev) => ({ ...prev, configWidget: null }))}
      />
    </div>
  );
}
