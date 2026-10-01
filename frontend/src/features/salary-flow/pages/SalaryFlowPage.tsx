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

function SalaryFlowBody({ data, month }: { data: SalaryFlowData; month: string }) {
  return (
    <>
      {data.salaryReceived === 0 && (
        <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-[13px]">
          No income on {data.salaryAccount.name} in {format(toDate(month), 'MMMM yyyy')}. Pick
          another month or the account your salary is paid into.
        </p>
      )}
      <SalaryStatCards data={data} />
      <SalaryFlowDiagram data={data} />
      {/* minmax(0,…) everywhere: a plain `1fr` track grows to its table's width and overflows. */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)]">
        <TransferDetailsTable data={data} />
        <ExpenseBreakdown
          data={data}
          className="md:order-last md:col-span-2 2xl:order-none 2xl:col-span-1"
        />
        <InvestmentsPanel data={data} />
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <RecentTransactionsTable data={data} />
        <NeedsAttentionTable data={data} />
      </div>
    </>
  );
}

export default function SalaryFlowPage() {
  const [params, setParams] = useSearchParams();
  const requested = MONTH.test(params.get('month') ?? '') ? params.get('month')! : undefined;
  const accountId = params.get('accountId') ?? undefined;
  const { data, isLoading, isError, refetch } = useSalaryFlow(requested, accountId);
  // Without ?month= the server picks the month (last month during the first few days).
  const month = requested ?? data?.month ?? format(new Date(), 'yyyy-MM');

  const update = (patch: Record<string, string>) =>
    setParams((prev) => ({ ...Object.fromEntries(prev), ...patch }), { replace: true });

  return (
    <div className="mx-auto min-w-0 max-w-[1440px] space-y-3">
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
      ) : hasSalaryAccount(data) ? (
        <SalaryFlowBody data={data} month={month} />
      ) : (
        <EmptyState
          title="No account to read a salary from"
          description="Add a bank account and record your salary as income to see where it goes."
        />
      )}
    </div>
  );
}
