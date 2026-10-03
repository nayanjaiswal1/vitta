import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowDownLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { SalaryFlowData, SalaryFlowRow } from '@shared/types/salary-flow';
import { MainTable, MainTableAction, MainTableAmount, type MainColumn } from '@/components/table';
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

function Description({ row }: { row: SalaryFlowRow }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-[13px]">
      <BrandLogo
        logo={getMerchantLogo(row.merchantName)}
        className="h-6 w-6 p-0.5"
        fallback={null}
      />
      <span className="max-w-[12rem] truncate sm:max-w-[16rem]">{row.description}</span>
    </span>
  );
}

const dateColumn: MainColumn = {
  key: 'date',
  label: 'Date',
  render: (v) => <span className="whitespace-nowrap text-[13px]">{day(v)}</span>,
};
const descriptionColumn: MainColumn = {
  key: 'description',
  label: 'Description',
  render: (_v, row: SalaryFlowRow) => <Description row={row} />,
};
const accountColumn: MainColumn = {
  key: 'account',
  label: 'Account',
  render: (v) => <span className="text-[13px]">{v}</span>,
};
const amountColumn: MainColumn = {
  key: 'amount',
  label: 'Amount',
  align: 'right',
  render: (v) => <MainTableAmount value={v} />,
};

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

export function RecentTransactionsTable({ data }: { data: SalaryFlowData }) {
  const open = useOpenTransactions(data);
  const money = useMoney(data.currency);
  const rows = data.recentTransactions;
  // The list is absolutely positioned: the card is sized by its grid neighbours, never by its row count.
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
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No transactions this month</p>
      ) : (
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
                      <p className="truncate text-sm font-medium text-foreground">
                        {r.description}
                      </p>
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
      )}
    </Panel>
  );
}

export function NeedsAttentionTable({ data }: { data: SalaryFlowData }) {
  const open = useOpenTransactions(data);
  const columns: MainColumn[] = [
    dateColumn,
    descriptionColumn,
    accountColumn,
    amountColumn,
    {
      key: 'id',
      label: 'Action',
      align: 'right',
      render: (id) => <MainTableAction onClick={() => open.one(id)} />,
    },
  ];
  return (
    <MainTable
      title="Needs Attention"
      subtitle="(Unlabelled Transactions)"
      badgeCount={data.needsAttention.count}
      headerLink={{ label: 'View All', onClick: () => open.list({ uncategorized: 'true' }) }}
      columns={columns}
      data={data.needsAttention.items}
      keyExtractor={(r) => r.id}
      onRowClick={(r) => open.one(r.id)}
      emptyMessage="All transactions are categorized"
      className="h-full"
    />
  );
}
