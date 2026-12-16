import type { ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import type { SalaryFlow, SalaryFlowData } from '@shared/types/salary-flow';
import { EmptyState, LoadingState, Card } from '@/design-system';
import { SalaryFlowHeader } from '../components/SalaryFlowHeader';
import { SalaryStatCards } from '../components/SalaryStatCards';
import { SalaryCreditCard } from '../components/flow/SalaryCreditCard';
import { TransfersColumn } from '../components/flow/TransfersColumn';
import { UsedForColumn } from '../components/flow/UsedForColumn';
import { ExpenseBreakdown } from '../components/ExpenseBreakdown';
import { InvestmentsPanel } from '../components/InvestmentsPanel';
import {
  NeedsAttentionTable,
  RecentTransactionsTable,
  TransferDetailsTable,
} from '../components/SalaryFlowTables';
import { useSalaryFlow } from '../useSalaryFlow';
import { MONTH, toDate } from '../month';

/** What a user can set on a widget (see the widget settings dialog). */
interface WidgetOptions {
  sections?: string[];
}

const hasSalaryAccount = (data: SalaryFlow): data is SalaryFlowData => data.salaryAccount !== null;

/** Month and account live in the URL, so every Salary Flow widget on the page shares them. */
function useSalaryFlowView() {
  const [params, setParams] = useSearchParams();
  const requested = MONTH.test(params.get('month') ?? '') ? params.get('month')! : undefined;
  const accountId = params.get('accountId') ?? undefined;
  const query = useSalaryFlow(requested, accountId);
  // Without ?month= the server picks the month (last month during the first few days).
  const month = requested ?? query.data?.month ?? format(new Date(), 'yyyy-MM');
  const update = (patch: Record<string, string>) =>
    setParams((prev) => ({ ...Object.fromEntries(prev), ...patch }), { replace: true });
  return { ...query, month, update };
}

/** A widget that draws once the salary data is ready; the header widget reports load/error/empty. */
function dataWidget(
  render: (data: SalaryFlowData, month: string, config?: WidgetOptions) => ReactElement,
) {
  return function SalaryFlowDataWidget({ config }: { config?: WidgetOptions }) {
    const { data, month } = useSalaryFlowView();
    return data && hasSalaryAccount(data) ? render(data, month, config) : null;
  };
}

/** Whether the Salary Flow widgets have anything to draw yet (they draw nothing until then). */
export function useSalaryFlowStatus(): 'loading' | 'error' | 'no-account' | 'ready' {
  const { data, isLoading, isError } = useSalaryFlowView();
  if (isLoading) return 'loading';
  if (isError || !data) return 'error';
  return hasSalaryAccount(data) ? 'ready' : 'no-account';
}

/** The month the dashboard filter is on, so non-salary widgets can follow it. */
export const useDashboardMonth = () => useSalaryFlowView().month;

/** Month and salary-account pickers; the dashboard shows them in its greeting card. */
export function SalaryFlowPicker() {
  const { data, month, update } = useSalaryFlowView();
  return (
    <SalaryFlowHeader
      month={month}
      onMonth={(m) => update({ month: m })}
      data={data}
      onAccount={(id) => update({ accountId: id })}
    />
  );
}

/** Reports loading, error and "no salary account" for the Salary Flow widgets below it. */
export function SalaryFlowHeaderWidget() {
  const { data, isLoading, isError, refetch } = useSalaryFlowView();
  return (
    <div className="min-w-0 space-y-3">
      {isLoading ? (
        <LoadingState message="Working out where your salary went…" />
      ) : isError || !data ? (
        <EmptyState
          title="Couldn't load your salary flow"
          description="Check your connection and try again."
          action={{ label: 'Try again', onClick: () => refetch() }}
        />
      ) : !hasSalaryAccount(data) ? (
        <EmptyState
          title="No account to read a salary from"
          description="Add a bank account and record your salary as income to see where it goes."
        />
      ) : null}
    </div>
  );
}

export const SalaryStatsWidget = dataWidget((data, month) => (
  <div className="min-w-0 space-y-3">
    {data.salaryReceived === 0 && (
      <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-sm">
        No income on {data.salaryAccount.name} in {format(toDate(month), 'MMMM yyyy')}. Pick another
        month or the account your salary is paid into.
      </p>
    )}
    <SalaryStatCards data={data} />
  </div>
));

export const SalaryCreditWidget = dataWidget((data) => <SalaryCreditCard data={data} />);
export const SalarySentWidget = dataWidget((data) => (
  <Card className="h-full min-w-0 p-4">
    <TransfersColumn data={data} />
  </Card>
));
export const SalaryUsedForWidget = dataWidget((data) => (
  <Card className="h-full min-w-0 p-4">
    <UsedForColumn data={data} />
  </Card>
));
export const SalaryExpensesWidget = dataWidget((data) => (
  <ExpenseBreakdown data={data} className="h-full" />
));
export const SalaryTransfersWidget = dataWidget((data) => <TransferDetailsTable data={data} />);
export const SalaryInvestmentsWidget = dataWidget((data) => <InvestmentsPanel data={data} />);
export const SalaryRecentWidget = dataWidget((data) => <RecentTransactionsTable data={data} />);
export const SalaryAttentionWidget = dataWidget((data) => <NeedsAttentionTable data={data} />);
