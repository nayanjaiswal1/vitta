import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowDownLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { SalaryFlowData, SalaryFlowRow } from '@shared/types/salary-flow';
import { MainTable, type MainColumn } from '@/components/table';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { cn } from '@/lib/utils';
import { Panel, ViewAll } from './Panel';
import { getMerchantLogo } from '@/lib/brand-logos';
import { useMoney } from '../useSalaryFlow';
import { monthTransactionsUrl } from '../month';

const day = (iso: string, pattern = 'd MMM yyyy') => format(new Date(`${iso}T00:00:00`), pattern);

/** Transactions list filtered to this month (and optionally more). */
function useOpenTransactions(data: SalaryFlowData) {
  const navigate = useNavigate();
  // Recent / needs-attention rows come from the salary account plus every account it paid into.
  const flowAccounts = [data.salaryAccount, ...data.transfers].map((a) => a.accountId).join(',');
  return {
    list: (extra: Record<string, string> = {}) =>
      navigate(monthTransactionsUrl(data.month, { accountIds: flowAccounts, ...extra })),
    one: (id: string) => navigate(`/transactions?transactionId=${id}`),
  };
}

export function TransferDetailsTable({ data }: { data: SalaryFlowData }) {
  const open = useOpenTransactions(data);
  const money = useMoney(data.currency);
  const columns: MainColumn[] = [
    { key: 'from', label: 'From', render: (v) => <span className="text-[13px]">{v}</span> },
    {
      key: 'to',
      label: 'To',
      render: (v) => (
        <span className="inline-flex items-center gap-1.5 text-[13px]">
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
          {v}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (v) => <span className="text-[13px] font-semibold tabular-nums">{money(v)}</span>,
    },
    {
      key: 'date',
      label: 'Date',
      render: (v) => <span className="text-[13px]">{day(v, 'd MMM')}</span>,
    },
  ];
  return (
    <MainTable
      title="Account Transfer Details"
      headerLink={{
        label: 'View Transactions',
        onClick: () => open.list({ accountIds: data.salaryAccount.accountId, type: 'transfer' }),
      }}
      columns={columns}
      data={data.transferDetails}
      keyExtractor={(r) => r.id}
      onRowClick={(r) => open.one(r.id)}
      emptyMessage="No transfers to your other accounts this month"
      className="h-full"
    />
  );
}

/** Card list of transactions; absolutely positioned so the card is sized by its grid neighbours, never by its row count. */
function TransactionList({
  data,
  rows,
  emptyMessage,
}: {
  data: SalaryFlowData;
  rows: SalaryFlowRow[];
  emptyMessage: string;
}) {
  const open = useOpenTransactions(data);
  const money = useMoney(data.currency);
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>;
  }
  return (
    <div className="relative -mx-4 mt-2 min-h-[14rem] flex-1">
      <ul className="custom-scrollbar absolute inset-0 divide-y divide-border/60 overflow-y-auto">
        {rows.map((r) => {
          const isIn = r.amount > 0;
          const isTransfer = r.type === 'transfer';
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => open.one(r.id)}
                className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/60"
              >
                <BrandLogo
                  logo={getMerchantLogo(r.merchantName)}
                  className="h-9 w-9 p-1"
                  fallback={
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      {isIn ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{r.description}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.category ?? 'Uncategorized'} · {r.account} · {day(r.date, 'd MMM')}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 text-sm font-semibold tabular-nums',
                    isTransfer
                      ? 'text-muted-foreground'
                      : isIn
                        ? 'text-success'
                        : 'text-foreground',
                  )}
                >
                  {isTransfer ? '' : isIn ? '+' : '−'}
                  {money(Math.abs(r.amount))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RecentTransactionsTable({ data }: { data: SalaryFlowData }) {
  const open = useOpenTransactions(data);
  return (
    <Panel
      title={
        <>
          Recent Transactions{' '}
          <span className="font-normal text-muted-foreground">(This Month)</span>
        </>
      }
      action={<ViewAll onClick={() => open.list()} />}
      className="h-full"
    >
      <TransactionList
        data={data}
        rows={data.recentTransactions}
        emptyMessage="No transactions this month"
      />
    </Panel>
  );
}

export function NeedsAttentionTable({ data }: { data: SalaryFlowData }) {
  const open = useOpenTransactions(data);
  return (
    <Panel
      title={
        <>
          Needs Attention{' '}
          <span className="font-normal text-muted-foreground">
            (Unlabelled Transactions
            {data.needsAttention.count ? ` · ${data.needsAttention.count}` : ''})
          </span>
        </>
      }
      action={<ViewAll onClick={() => open.list({ uncategorized: 'true' })} />}
      className="h-full"
    >
      <TransactionList
        data={data}
        rows={data.needsAttention.items}
        emptyMessage="All transactions are categorized"
      />
    </Panel>
  );
}
