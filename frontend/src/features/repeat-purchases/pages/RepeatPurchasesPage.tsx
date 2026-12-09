import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Repeat, TrendingDown, TrendingUp } from 'lucide-react';
import type { RepeatPurchase } from '@shared/types/repeat-purchases';
import { analyticsApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { useCurrency } from '@/hooks/useCurrency';
import { PageTitle } from '@/components/ui/PageTitle';
import { Card, Input, QueryBoundary, cn } from '@/design-system';

type Filter = 'all' | RepeatPurchase['status'];

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'soon', label: 'Due this week' },
  { id: 'later', label: 'Later' },
];

const STATUS_STYLE: Record<RepeatPurchase['status'], string> = {
  overdue: 'bg-destructive/10 text-destructive',
  soon: 'bg-warning/10 text-warning',
  later: 'bg-muted text-muted-foreground',
};

const dueText = (item: RepeatPurchase) => {
  const n = Math.abs(item.daysUntil);
  const days = `${n} day${n === 1 ? '' : 's'}`;
  if (item.daysUntil < 0) return `Overdue by ${days}`;
  return item.daysUntil === 0 ? 'Due today' : `Due in ${days}`;
};

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** What we buy again and again, ordered by what is needed next. */
export default function RepeatPurchasesPage() {
  useSetPageTitle('Buy Again');
  const { format } = useCurrency();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.analytics.repeatPurchases(),
    queryFn: () => analyticsApi.getRepeatPurchases(),
  });

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (query.data?.items ?? []).filter(
      (i) =>
        (filter === 'all' || i.status === filter) &&
        (!term || `${i.name} ${i.merchant ?? ''}`.toLowerCase().includes(term)),
    );
  }, [query.data, filter, search]);

  const count = (s: RepeatPurchase['status']) =>
    (query.data?.items ?? []).filter((i) => i.status === s).length;

  return (
    <div className="space-y-4">
      <PageTitle
        title="Buy Again"
        description="Things you buy repeatedly, in the order you will need them next"
      />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm',
              filter === f.id ? 'border-primary bg-primary/10 text-primary' : 'border-border',
            )}
          >
            {f.label}
            {f.id !== 'all' && <span className="ml-1.5 opacity-70">{count(f.id)}</span>}
          </button>
        ))}
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items or shops"
          className="ml-auto w-full sm:w-64"
        />
      </div>

      <QueryBoundary
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        data={query.data}
        onRetry={query.refetch}
        isEmpty={(d) => !d?.items?.length}
        errorTitle="Failed to load repeat purchases"
        empty={{
          icon: Repeat,
          title: 'Nothing bought twice yet',
          description:
            'Items show up here once the same item appears on two different days in your purchases (add items to a transaction, or import an order).',
        }}
      >
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Nothing matches.</p>
        ) : (
          <div className="space-y-2">
            {items.map((item, index) => {
              const expanded = open === item.key;
              const Trend = item.priceChangePct < 0 ? TrendingDown : TrendingUp;
              return (
                <Card key={item.key} className="p-0">
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : item.key)}
                    className="flex w-full items-center gap-3 p-4 text-left"
                    aria-expanded={expanded}
                  >
                    <span className="w-6 shrink-0 text-center text-sm text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-foreground">
                        {item.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.merchant ? `${item.merchant} · ` : ''}every ~{item.everyDays} days ·
                        bought {item.timesBought}× · last {shortDate(item.lastDate)}
                      </span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block text-sm font-medium">{format(item.lastPrice)}</span>
                      {item.priceChangePct !== 0 && (
                        <span
                          className={cn(
                            'flex items-center justify-end gap-1 text-xs',
                            item.priceChangePct > 0 ? 'text-destructive' : 'text-success',
                          )}
                        >
                          <Trend className="h-3 w-3" />
                          {Math.abs(item.priceChangePct)}%
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium',
                        STATUS_STYLE[item.status],
                      )}
                    >
                      {dueText(item)}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 transition-transform',
                        expanded && 'rotate-180',
                      )}
                    />
                  </button>

                  {expanded && (
                    <div className="border-t border-border px-4 py-3 text-sm">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Expected {shortDate(item.nextDate)} · average {format(item.avgPrice)} ·
                        first bought {shortDate(item.firstDate)}
                      </p>
                      <ul className="space-y-1">
                        {item.history.map((h) => (
                          <li key={h.date} className="flex justify-between">
                            <span>
                              {shortDate(h.date)}
                              {h.merchant ? ` · ${h.merchant}` : ''}
                            </span>
                            <span className="font-medium">{format(h.unitPrice)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
