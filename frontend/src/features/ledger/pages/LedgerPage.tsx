import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { transactionsApi, accountsApi, categoriesApi } from '@services/api';
import { extractArrayData, getErrorMessage } from '@/utils/response';
import { formatCurrency } from '@/utils/currency';

// ponytail: one page, backend data only — expenses, income, transfers, accounts, monthly stats.
const PAGE_LIMIT = 200;
const DEFAULT_MONTHS = 3;
const TYPES = ['expense', 'income', 'transfer'] as const;
type TxType = (typeof TYPES)[number];

const today = () => format(new Date(), 'yyyy-MM-dd');
const emptyForm = {
  type: 'expense' as TxType,
  amount: '',
  description: '',
  date: today(),
  accountId: '',
  transferToAccountId: '',
  categoryId: '',
};

const input =
  'rounded-md border border-border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary';

export default function LedgerPage() {
  const qc = useQueryClient();
  // Last 3 months, so the page isn't blank early in a month.
  const [from, setFrom] = useState(
    format(startOfMonth(subMonths(new Date(), DEFAULT_MONTHS - 1)), 'yyyy-MM-dd'),
  );
  const [to, setTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [type, setType] = useState<'' | TxType>('');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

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

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      <h1 className="text-2xl font-semibold">Ledger</h1>

      {/* Summary */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Income" value={stats?.income} className="text-success" />
        <Stat label="Expense" value={stats?.expense} className="text-destructive" />
        <Stat label="Savings" value={stats?.savings} />
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">Transactions</div>
          <div className="text-xl font-semibold">{stats?.transactionCount ?? '—'}</div>
        </div>
      </section>

      {/* Accounts */}
      <section className="flex gap-3 overflow-x-auto pb-1">
        {accounts.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAccountId(accountId === a.id ? '' : a.id)}
            className={`min-w-40 rounded-lg border bg-card p-3 text-left ${
              accountId === a.id ? 'border-primary' : 'border-border'
            }`}
          >
            <div className="truncate text-xs text-muted-foreground">{a.name}</div>
            <div className="font-semibold">{formatCurrency(Number(a.balance), a.currency)}</div>
          </button>
        ))}
      </section>

      {/* Quick add */}
      <form
        onSubmit={submit}
        className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-card p-3"
      >
        <select className={input} value={form.type} onChange={set('type')} aria-label="Type">
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          className={`${input} w-28`}
          type="number"
          step="0.01"
          placeholder="Amount"
          value={form.amount}
          onChange={set('amount')}
          required
          aria-label="Amount"
        />
        <input
          className={`${input} flex-1`}
          placeholder="Description"
          value={form.description}
          onChange={set('description')}
          maxLength={200}
          required
          aria-label="Description"
        />
        <input
          className={input}
          type="date"
          value={form.date}
          onChange={set('date')}
          required
          aria-label="Date"
        />
        <select
          className={input}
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
            className={input}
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
            className={input}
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
        <button
          type="submit"
          disabled={create.isPending}
          className="rounded-md bg-primary px-4 py-1.5 text-sm text-primary-foreground disabled:opacity-50"
        >
          {create.isPending ? 'Saving…' : 'Add'}
        </button>
      </form>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {/* Filters */}
      <section className="flex flex-wrap gap-2">
        <input
          className={input}
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          aria-label="From date"
        />
        <input
          className={input}
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          aria-label="To date"
        />
        <select
          className={input}
          value={type}
          onChange={(e) => setType(e.target.value as '' | TxType)}
          aria-label="Filter type"
        >
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className={input}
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
        <input
          className={`${input} flex-1`}
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search"
        />
      </section>

      {/* Transactions */}
      <section className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-2">Date</th>
              <th className="p-2">Description</th>
              <th className="p-2">Category</th>
              <th className="p-2">Account</th>
              <th className="p-2 text-right">Amount</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {txQuery.isLoading && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {txQuery.isError && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-destructive">
                  {getErrorMessage(txQuery.error)}
                </td>
              </tr>
            )}
            {!txQuery.isLoading && !txQuery.isError && transactions.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-muted-foreground">
                  No transactions
                </td>
              </tr>
            )}
            {transactions.map((t) => {
              const amount = Number(t.amount);
              const color =
                t.type === 'income' || amount < 0
                  ? 'text-success'
                  : t.type === 'expense'
                    ? 'text-destructive'
                    : '';
              return (
                <tr key={t.id} className="border-t border-border">
                  <td className="whitespace-nowrap p-2">
                    {format(new Date(t.date), 'dd MMM yyyy')}
                  </td>
                  <td className="p-2">{t.description}</td>
                  <td className="p-2 text-muted-foreground">
                    {t.type === 'transfer' ? 'Transfer' : (t.category?.name ?? '—')}
                  </td>
                  <td className="p-2 text-muted-foreground">
                    {t.account?.name ?? accountName[t.accountId] ?? '—'}
                    {t.type === 'transfer' && ` → ${accountName[t.transferToAccountId] ?? '?'}`}
                  </td>
                  <td className={`whitespace-nowrap p-2 text-right font-medium ${color}`}>
                    {formatCurrency(amount, t.currency ?? t.account?.currency)}
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        window.confirm('Delete this transaction?') && remove.mutate(t.id)
                      }
                      disabled={remove.isPending}
                      className="text-xs text-destructive hover:underline"
                      aria-label={`Delete ${t.description}`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {transactions.length >= PAGE_LIMIT && (
          <p className="p-2 text-xs text-muted-foreground">
            Showing first {PAGE_LIMIT} — narrow the filters.
          </p>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  className = '',
}: {
  label: string;
  value?: number;
  className?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-xl font-semibold ${className}`}>
        {value === undefined ? '—' : formatCurrency(Number(value))}
      </div>
    </div>
  );
}
