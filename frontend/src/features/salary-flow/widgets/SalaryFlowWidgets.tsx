import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import type { SalaryFlow, SalaryFlowData } from '@shared/types/salary-flow';
import { EmptyState, LoadingState } from '@/components/ui/EmptyState';
import { SalaryFlowHeader } from '../components/SalaryFlowHeader';
import { SalaryStatCards } from '../components/SalaryStatCards';
import { SalaryFlowDiagram } from '../components/SalaryFlowDiagram';
import { ExpenseBreakdown } from '../components/ExpenseBreakdown';
import { InvestmentsPanel } from '../components/InvestmentsPanel';
import {
  NeedsAttentionTable,
  RecentTransactionsTable,
  TransferDetailsTable,
} from '../components/SalaryFlowTables';
import { useSalaryFlow } from '../useSalaryFlow';
import { MONTH, toDate } from '../month';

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
function dataWidget(render: (data: SalaryFlowData, month: string) => JSX.Element) {
  return function SalaryFlowDataWidget() {
    const { data, month } = useSalaryFlowView();
    return data && hasSalaryAccount(data) ? render(data, month) : null;
  };
}

export function SalaryFlowHeaderWidget() {
  const { data, isLoading, isError, refetch, month, update } = useSalaryFlowView();
  return (
    <div className="min-w-0 space-y-3">
      <SalaryFlowHeader
        month={month}
        onMonth={(m) => update({ month: m })}
        data={data}
        onAccount={(id) => update({ accountId: id })}
      />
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
      <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-[13px]">
        No income on {data.salaryAccount.name} in {format(toDate(month), 'MMMM yyyy')}. Pick another
        month or the account your salary is paid into.
      </p>
    )}
    <SalaryStatCards data={data} />
  </div>
));

export const SalaryDiagramWidget = dataWidget((data) => <SalaryFlowDiagram data={data} />);
export const SalaryTransfersWidget = dataWidget((data) => <TransferDetailsTable data={data} />);
export const SalaryExpensesWidget = dataWidget((data) => <ExpenseBreakdown data={data} />);
export const SalaryInvestmentsWidget = dataWidget((data) => <InvestmentsPanel data={data} />);
export const SalaryRecentWidget = dataWidget((data) => <RecentTransactionsTable data={data} />);
export const SalaryAttentionWidget = dataWidget((data) => <NeedsAttentionTable data={data} />);
