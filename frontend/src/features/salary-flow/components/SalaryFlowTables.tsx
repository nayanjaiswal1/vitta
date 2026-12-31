import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import type { SalaryFlowData, SalaryFlowRow } from '@shared/types/salary-flow';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { cn } from '@/lib/utils';
import { Panel, ViewAll } from './Panel';
import { getMerchantLogo } from '@/lib/brand-logos';
import { useMoney } from '../useSalaryFlow';
import { monthTransactionsUrl } from '../month';

const day = (iso: string) => format(new Date(`${iso}T00:00:00`), 'd MMM');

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
                    {r.category ?? 'Uncategorized'} · {r.account} · {day(r.date)}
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

export function RecentTransactionsTable({ data, title }: { data: SalaryFlowData; title?: string }) {
  const open = useOpenTransactions(data);
  return (
    <Panel
      title={title || 'Recent Transactions'}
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

export function NeedsAttentionTable({ data, title }: { data: SalaryFlowData; title?: string }) {
  const open = useOpenTransactions(data);
  const { count } = data.needsAttention;
  return (
    <Panel
      title={
        <>
          {title || 'Needs Attention'}
          {count > 0 && (
            <span className="font-normal text-muted-foreground"> {count} uncategorized</span>
          )}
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
