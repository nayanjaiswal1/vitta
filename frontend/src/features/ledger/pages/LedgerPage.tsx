import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, subMonths, isToday, isYesterday } from 'date-fns';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Hash,
  Loader2,
  PiggyBank,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { transactionsApi, accountsApi, categoriesApi } from '@services/api';
import { extractArrayData, getErrorMessage } from '@/utils/response';
import { formatCurrency } from '@/utils/currency';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StatTile } from '@/components/ui/StatTile';
import { Tabs } from '@components/tabs';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';
import { TransactionIcon } from '@/features/transactions/components/TransactionIcon';

// ponytail: one page, backend data only — expenses, income, transfers, accounts, monthly stats.
const PAGE_LIMIT = 200;
const TYPES = ['expense', 'income', 'transfer'] as const;
type TxType = (typeof TYPES)[number];
const TYPE_LABEL: Record<TxType, string> = {
  expense: 'Expense',
  income: 'Income',
  transfer: 'Transfer',
};

const ymd = (d: Date) => format(d, 'yyyy-MM-dd');
const PERIODS = {
  month: { label: 'This month', months: 1 },
  quarter: { label: '3 months', months: 3 },
  half: { label: '6 months', months: 6 },
} as const;
type Period = keyof typeof PERIODS | 'custom';

const rangeFor = (months: number) => ({
  from: ymd(startOfMonth(subMonths(new Date(), months - 1))),
  to: ymd(endOfMonth(new Date())),
});

const emptyForm = {
  type: 'expense' as TxType,
  amount: '',
  description: '',
  date: ymd(new Date()),
  accountId: '',
  transferToAccountId: '',
  categoryId: '',
};

const field =
  'h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring';

function dayLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(
    date,
    date.getFullYear() === new Date().getFullYear() ? 'EEE, d MMM' : 'd MMM yyyy',
  );
}

export default function LedgerPage() {
  const qc = useQueryClient();
  // Last 3 months by default, so the page isn't blank early in a month.
  const [period, setPeriod] = useState<Period>('quarter');
  const [{ from, to }, setRange] = useState(rangeFor(PERIODS.quarter.months));
  const [type, setType] = useState<'' | TxType>('');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<any>(null);

  const filters = {
    startDate: from || undefined,
    endDate: to || undefined,
    type: type || undefined,
    accountId: accountId || undefined,
    categoryId: categoryId || undefined,
    search: search.trim() || undefined,
    limit: PAGE_LIMIT,
  };

  const txQuery = useQuery({
    queryKey: ['ledger', 'transactions', filters],
    queryFn: () => transactionsApi.getAll(filters),
  });
  const statsQuery = useQuery({
    queryKey: ['ledger', 'stats', from, to],
    queryFn: () => transactionsApi.getStats(from, to),
    enabled: !!from && !!to,
  });
  const accountsQuery = useQuery({
    queryKey: ['ledger', 'accounts'],
    queryFn: () => accountsApi.getAll(),
  });
  const categoriesQuery = useQuery({
    queryKey: ['ledger', 'categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const transactions = extractArrayData<any>(txQuery.data);
  const accounts = extractArrayData<any>(accountsQuery.data);
  const categories = extractArrayData<any>(categoriesQuery.data);
  const accountName = useMemo(
    () => Object.fromEntries(accounts.map((a) => [a.id, a.name])),
    [accounts],
  );
  const stats = statsQuery.data as
    | { income: number; expense: number; savings: number; transactionCount: number }
    | undefined;

  // Day groups, in the order the API returns (newest first).
  const days = useMemo(() => {
    const groups: { key: string; date: Date; items: any[] }[] = [];
    for (const t of transactions) {
      const key = ymd(new Date(t.date));
      const last = groups[groups.length - 1];
      if (last?.key === key) last.items.push(t);
      else groups.push({ key, date: new Date(t.date), items: [t] });
    }
    return groups;
  }, [transactions]);

  const refresh = () => qc.invalidateQueries({ queryKey: ['ledger'] });

  const create = useMutation({
    mutationFn: () =>
      transactionsApi.create({
        type: form.type,
        amount: Number(form.amount),
        description: form.description.trim(),
        date: form.date,
        accountId: form.accountId,
        transferToAccountId: form.type === 'transfer' ? form.transferToAccountId : undefined,
        categoryId: form.type !== 'transfer' && form.categoryId ? form.categoryId : undefined,
      }),
    onSuccess: () => {
      setForm({ ...emptyForm, type: form.type, accountId: form.accountId });
      setError('');
      refresh();
    },
    onError: (e) => setError(getErrorMessage(e, 'Could not save transaction')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => transactionsApi.delete(id),
    onSuccess: refresh,
    onError: (e) => setError(getErrorMessage(e, 'Could not delete transaction')),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.accountId) return setError('Pick an account');
    if (
      form.type === 'transfer' &&
      (!form.transferToAccountId || form.transferToAccountId === form.accountId)
    )
      return setError('Pick a different destination account');
    if (!Number(form.amount)) return setError('Amount must not be zero');
    create.mutate();
  };

  const set = (k: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const pickPeriod = (p: Period) => {
    setPeriod(p);
    if (p !== 'custom') setRange(rangeFor(PERIODS[p].months));
  };

  const money = (v?: number) => (v === undefined ? '—' : formatCurrency(Number(v)));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      {/* Header + period */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Ledger</h1>
          <p className="text-sm text-muted-foreground">
            {format(new Date(from), 'd MMM yyyy')} – {format(new Date(to), 'd MMM yyyy')}
          </p>
        </div>
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <Tabs
            tabs={[
              ...Object.entries(PERIODS).map(([id, p]) => ({ id, label: p.label })),
              { id: 'custom', label: 'Custom' },
            ]}
            activeTab={period}
            onTabChange={(id) => pickPeriod(id as Period)}
            variant="pills"
          />
        </div>
      </header>

      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
          <label className="space-y-1 text-xs text-muted-foreground">
            From
            <input
              className={field}
              type="date"
              value={from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            To
            <input
              className={field}
              type="date"
              value={to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
          </label>
        </div>
      )}

      {/* Summary */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
        <StatTile
          label="Income"
          value={money(stats?.income)}
          tone="success"
          icon={ArrowDownLeft}
          valueClassName="text-success"
        />
        <StatTile
          label="Expense"
          value={money(stats?.expense)}
          tone="destructive"
          icon={ArrowUpRight}
        />
        <StatTile label="Savings" value={money(stats?.savings)} tone="primary" icon={PiggyBank} />
        <StatTile
          label="Transactions"
          value={stats?.transactionCount ?? '—'}
          tone="muted"
          icon={Hash}
        />
      </section>

      {/* Accounts: tap one to filter by it */}
      {accounts.length > 0 && (
        <section aria-label="Accounts">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {accounts.map((a) => {
              const active = accountId === a.id;
              const balance = Number(a.balance);
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAccountId(active ? '' : a.id)}
                  className={cn(
                    'flex min-w-[170px] shrink-0 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-border-strong',
                  )}
                >
                  <AccountIcon account={a} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs text-muted-foreground">{a.name}</span>
                    <span
                      className={cn(
                        'block text-sm font-semibold tabular-nums',
                        balance < 0 ? 'text-destructive' : 'text-foreground',
                      )}
                    >
                      {formatCurrency(balance, a.currency)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick add */}
      <Card className="p-4">
        <form onSubmit={submit} className="space-y-3" aria-label="Add a transaction">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Quick add</h2>
            <Tabs
              tabs={TYPES.map((t) => ({ id: t, label: TYPE_LABEL[t] }))}
              activeTab={form.type}
              onTabChange={(id) => setForm((f) => ({ ...f, type: id as TxType }))}
              variant="pills"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-12">
            <input
              className={cn(field, 'md:col-span-2')}
              type="number"
              inputMode="decimal"
              step="0.01"
              placeholder="Amount"
              value={form.amount}
              onChange={set('amount')}
              required
              aria-label="Amount"
            />
            <input
              className={cn(field, 'md:col-span-2')}
              type="date"
              value={form.date}
              onChange={set('date')}
              required
              aria-label="Date"
            />
            <input
              className={cn(field, 'col-span-2 md:col-span-4')}
              placeholder="Description"
              value={form.description}
              onChange={set('description')}
              maxLength={200}
              required
              aria-label="Description"
            />
            <select
              className={cn(field, 'md:col-span-2')}
              value={form.accountId}
              onChange={set('accountId')}
              aria-label={form.type === 'transfer' ? 'From account' : 'Account'}
            >
              <option value="">{form.type === 'transfer' ? 'From account' : 'Account'}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {form.type === 'transfer' ? (
              <select
                className={cn(field, 'md:col-span-2')}
                value={form.transferToAccountId}
                onChange={set('transferToAccountId')}
                aria-label="To account"
              >
                <option value="">To account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                className={cn(field, 'md:col-span-2')}
                value={form.categoryId}
                onChange={set('categoryId')}
                aria-label="Category"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="min-h-[1.25rem] text-sm text-destructive" role="alert">
              {error}
            </p>
            <Button type="submit" disabled={create.isPending} className="shrink-0">
              {create.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {create.isPending ? 'Saving…' : `Add ${TYPE_LABEL[form.type].toLowerCase()}`}
            </Button>
          </div>
        </form>
      </Card>

      {/* Filters */}
      <section
        className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_160px_200px]"
        aria-label="Filters"
      >
        <div className="relative col-span-2 sm:col-span-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            className={cn(field, 'pl-9')}
            type="search"
            placeholder="Search transactions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search"
          />
        </div>
        <select
          className={field}
          value={type}
          onChange={(e) => setType(e.target.value as '' | TxType)}
          aria-label="Filter type"
        >
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
        <select
          className={field}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Filter category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </section>

      {/* Transactions, grouped by day */}
      <section aria-label="Transactions" className="space-y-4">
        {txQuery.isLoading && (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        )}
        {txQuery.isError && (
          <p className="py-10 text-center text-sm text-destructive">
            {getErrorMessage(txQuery.error)}
          </p>
        )}
        {!txQuery.isLoading && !txQuery.isError && transactions.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No transactions in this period
          </p>
        )}

        {days.map((day) => (
          <div key={day.key}>
            <h3 className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {dayLabel(day.date)}
            </h3>
            <Card className="divide-y divide-border/60 overflow-hidden">
              {day.items.map((t) => {
                const amount = Number(t.amount);
                const isTransfer = t.type === 'transfer';
                const isIn = t.type === 'income' || amount < 0;
                const from = t.account?.name ?? accountName[t.accountId] ?? '—';
                return (
                  <div
                    key={t.id}
                    className="group flex min-h-[60px] items-center gap-3 px-3 py-2.5"
                  >
                    <TransactionIcon transaction={t} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {t.description}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {isTransfer
                          ? `${from} → ${accountName[t.transferToAccountId] ?? '?'}`
                          : `${t.category?.name ?? 'Uncategorized'} · ${from}`}
                      </p>
                    </div>
                    <p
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
                      {formatCurrency(Math.abs(amount), t.currency ?? t.account?.currency)}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setPendingDelete(t)}
                      disabled={remove.isPending}
                      className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100"
                      aria-label={`Delete ${t.description}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </Card>
          </div>
        ))}

        {transactions.length >= PAGE_LIMIT && (
          <p className="text-center text-xs text-muted-foreground">
            Showing the first {PAGE_LIMIT} — narrow the period or filters.
          </p>
        )}
      </section>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete.id);
          setPendingDelete(null);
        }}
        title="Delete this transaction?"
        message={`“${pendingDelete?.description ?? ''}” will be removed and the account balance updated.`}
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
