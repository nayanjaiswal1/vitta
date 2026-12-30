import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Search, ShoppingBasket, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import type { Purchase } from '@shared/types/purchases';
import { analyticsApi, type PriceNoteInput } from '@services/api/analytics.api';
import { queryKeys } from '@/lib/queryKeys';
import { getMerchantLogo } from '@/lib/brand-logos';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { useCurrency } from '@/hooks/useCurrency';
import { useUrlTab } from '@/hooks/useUrlTab';
import { useUrlParams } from '@/hooks/useUrlParams';
import { Tabs } from '@/components/tabs';
import { FilterChip } from '@/components/filters/FilterChip';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, EmptyState, Input, Label, Modal, QueryBoundary, cn } from '@/design-system';

const TABS = ['all', 'due'] as const;

/** URL params of the filter chips. */
const CHIP_KEYS = ['shop', 'category', 'bought', 'price', 'sort'];
/** Between several picked values; shop and category names may hold commas. */
const SEP = '|';

const BOUGHT = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];
const PRICE = [
  { value: 'up', label: 'Price went up' },
  { value: 'down', label: 'Price went down' },
];
const SORTS: Record<string, { label: string; compare: (a: Purchase, b: Purchase) => number }> = {
  recent: { label: 'Newest first', compare: (a, b) => b.lastDate.localeCompare(a.lastDate) },
  often: { label: 'Bought most often', compare: (a, b) => b.timesBought - a.timesBought },
  high: { label: 'Highest price', compare: (a, b) => b.lastPrice - a.lastPrice },
  low: { label: 'Lowest price', compare: (a, b) => a.lastPrice - b.lastPrice },
  name: { label: 'Name A to Z', compare: (a, b) => a.name.localeCompare(b.name) },
};
const SORT_OPTIONS = Object.entries(SORTS).map(([value, { label }]) => ({ value, label }));

const uniqueSorted = (values: (string | null)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));

const daysSince = (iso: string) => (Date.now() - Date.parse(`${iso}T00:00:00`)) / 86_400_000;

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const place = (merchant: string | null, location: string | null) =>
  [merchant, location].filter(Boolean).join(' · ');

/** Only when it matters: overdue or due within a week. A nudge, never an error, so it isn't red. */
const dueText = ({ due }: Purchase) => {
  if (!due || due.status === 'later') return null;
  if (due.daysUntil === 0) return 'Due today';
  const n = Math.abs(due.daysUntil);
  const days = `${n} day${n === 1 ? '' : 's'}`;
  return due.daysUntil < 0 ? `Overdue ${days}` : `Due in ${days}`;
};
const isDue = (item: Purchase) => dueText(item) !== null;

/** The item's own icon, else the shop's logo, else a plain bag. */
function ItemIcon({ item }: { item: Purchase }) {
  const tile = (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
      <DynamicIcon
        name={item.icon ?? 'ShoppingBag'}
        fallback="ShoppingBag"
        className="h-4 w-4"
        aria-hidden="true"
      />
    </span>
  );
  if (item.icon) return tile;
  return (
    <BrandLogo
      logo={getMerchantLogo(item.history[0].merchant)}
      className="h-9 w-9 p-1.5"
      fallback={tile}
    />
  );
}

/** Last price against the average of the earlier ones. */
function PriceChange({ pct }: { pct: number }) {
  const rounded = Math.round(Math.abs(pct));
  if (rounded === 0) return null;
  const up = pct > 0;
  const Trend = up ? TrendingUp : TrendingDown;
  return (
    <span
      title="Compared with your earlier average"
      className={cn('flex items-center gap-1 text-xs', up ? 'text-destructive' : 'text-success')}
    >
      <Trend className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">{up ? 'Up' : 'Down'}</span>
      {rounded}%
    </span>
  );
}

/** Everything bought (and prices noted), across shops and places. */
export default function PurchasesPage() {
  useSetPageTitle('Purchases');
  const { format } = useCurrency();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useUrlTab(TABS);
  const { getParam, setParam, setParams } = useUrlParams();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [noting, setNoting] = useState<Partial<PriceNoteInput> | null>(null);

  const query = useQuery({
    queryKey: queryKeys.analytics.purchases(),
    queryFn: () => analyticsApi.getPurchases(),
  });
  const all = query.data?.items ?? [];
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.analytics.purchases() });

  const removeNote = useMutation({
    mutationFn: (id: string) => analyticsApi.deletePriceNote(id),
    onSuccess: refresh,
    onError: () => toast.error('Could not remove the price'),
  });

  const categories = useMemo(() => uniqueSorted(all.map((i) => i.category)), [all]);
  const shops = useMemo(
    () => uniqueSorted(all.flatMap((i) => i.history.map((h) => h.merchant))),
    [all],
  );

  const shop = getParam('shop');
  const category = getParam('category');
  const bought = getParam('bought');
  const price = getParam('price');
  const sort = getParam('sort');

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    const inShops = shop.split(SEP).filter(Boolean);
    const inCategories = category.split(SEP).filter(Boolean);
    const matching = all.filter((i) => {
      const change = Math.round(i.priceChangePct);
      return (
        (filter === 'all' || isDue(i)) &&
        (!inShops.length || i.history.some((h) => h.merchant && inShops.includes(h.merchant))) &&
        (!inCategories.length || (i.category !== null && inCategories.includes(i.category))) &&
        (!Number(bought) || daysSince(i.lastDate) <= Number(bought)) &&
        (price !== 'up' || change > 0) &&
        (price !== 'down' || change < 0) &&
        (!term ||
          [i.name, i.merchant, ...i.history.flatMap((h) => [h.merchant, h.location])]
            .join(' ')
            .toLowerCase()
            .includes(term))
      );
    });
    return SORTS[sort] ? matching.sort(SORTS[sort].compare) : matching;
  }, [all, filter, shop, category, bought, price, sort, search]);
  const dueCount = all.filter(isDue).length;
  const opened = all.find((i) => i.key === open);
  const dueItems = items.filter(isDue);
  // A chosen sort order runs over the whole list, so it isn't split into sections.
  const sections = (
    SORTS[sort]
      ? [{ id: 'all', title: SORTS[sort].label, items }]
      : [
          { id: 'due', title: 'Time to buy again', items: dueItems },
          {
            id: 'rest',
            title: dueItems.length ? 'Everything else' : 'All items',
            items: items.filter((i) => !isDue(i)),
          },
        ]
  ).filter((section) => section.items.length > 0);

  const hasChips = CHIP_KEYS.some((key) => getParam(key));
  const clearFilters = () => {
    setParams({}, { removeKeys: ['tab', ...CHIP_KEYS] });
    setSearch('');
  };
  const single = (key: string, label: string, options: typeof BOUGHT, resetLabel?: string) => {
    const value = getParam(key);
    return (
      <FilterChip
        label={label}
        selected={options.find((o) => o.value === value)?.label}
        options={options}
        isSelected={(v) => v === value}
        onSelect={(v) => setParam(key, v)}
        resetLabel={resetLabel}
      />
    );
  };
  const multi = (key: string, label: string, plural: string, names: string[]) => {
    const picked = getParam(key).split(SEP).filter(Boolean);
    if (!names.length) return null;
    return (
      <FilterChip
        label={label}
        selected={picked.length > 1 ? `${picked.length} ${plural}` : picked[0]}
        options={names.map((name) => ({ value: name, label: name }))}
        isSelected={(v) => picked.includes(v)}
        onSelect={(v) =>
          setParam(
            key,
            v && (picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v]).join(SEP),
          )
        }
        keepOpen
      />
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          variant="pills"
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'due', label: 'Buy again', count: dueCount || undefined },
          ]}
          activeTab={filter}
          onTabChange={setFilter}
        />
        <Button
          className="ml-auto px-3 sm:px-4 md:order-last md:ml-0"
          onClick={() => setNoting({})}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Note a price
        </Button>
        <div className="relative w-full sm:w-auto sm:flex-1 md:ml-auto md:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search purchases"
            placeholder="Search items, shops or places…"
            className="w-full pl-9"
          />
        </div>
      </div>

      {all.length > 0 && (
        <div
          role="group"
          aria-label="Filters"
          className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0"
        >
          {multi('shop', 'Shop', 'shops', shops)}
          {multi('category', 'Category', 'categories', categories)}
          {single('bought', 'Last bought', BOUGHT, 'Any time')}
          {single('price', 'Price change', PRICE)}
          {single('sort', 'Sort', SORT_OPTIONS, 'Due first')}
          {hasChips && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-full px-3 text-xs"
              onClick={clearFilters}
            >
              Clear all
            </Button>
          )}
        </div>
      )}

      <QueryBoundary
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        data={query.data}
        onRetry={query.refetch}
        isEmpty={(d) => !d?.items?.length}
        errorTitle="Failed to load purchases"
        empty={{
          icon: ShoppingBasket,
          title: 'No purchases yet',
          description:
            'Items show up here from receipts and invoices you import, or note a price you saw to compare later.',
        }}
      >
        {items.length === 0 ? (
          <EmptyState
            size="sm"
            icon={Search}
            title="No matching purchases"
            description="Try another search or remove a filter."
            action={{ label: 'Clear filters', onClick: clearFilters, variant: 'outline' }}
          />
        ) : (
          <div className="space-y-6">
            {sections.map((section) => (
              <section key={section.id} aria-labelledby={`purchases-${section.id}`}>
                <h2
                  id={`purchases-${section.id}`}
                  className="mb-3 text-sm font-semibold text-foreground"
                >
                  {section.title}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {section.items.length}
                  </span>
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {section.items.map((item) => {
                    const last = item.history[0];
                    const due = dueText(item);
                    const where = place(last.merchant, last.location) || 'Unknown shop';
                    const when = `${shortDate(last.date)}${item.timesBought > 1 ? `, ${item.timesBought} times` : ''}`;
                    return (
                      <Card
                        key={item.key}
                        className="flex flex-col overflow-hidden transition-colors hover:border-border-strong hover:bg-card-hover"
                      >
                        <button
                          type="button"
                          onClick={() => setOpen(item.key)}
                          className="flex w-full flex-1 cursor-pointer flex-col gap-4 rounded-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          aria-haspopup="dialog"
                        >
                          <span className="flex w-full items-start gap-3">
                            <ItemIcon item={item} />
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 text-sm font-medium text-foreground">
                                {item.name}
                                {item.unit && (
                                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                    {item.unit}
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                {where}, {when}
                              </span>
                            </span>
                          </span>
                          <span className="mt-auto flex w-full items-center gap-2">
                            <span className="text-lg font-semibold tabular-nums text-foreground">
                              {format(item.lastPrice)}
                            </span>
                            <PriceChange pct={item.priceChangePct} />
                            {due && (
                              <span className="ml-auto whitespace-nowrap rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
                                {due}
                              </span>
                            )}
                          </span>
                        </button>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </QueryBoundary>

      {opened && (
        <PurchaseModal
          item={opened}
          onClose={() => setOpen(null)}
          onRemoveNote={(id) => removeNote.mutate(id)}
          onNote={() => {
            setOpen(null);
            setNoting({
              product: opened.name,
              unit: opened.unit ?? undefined,
              category: opened.category ?? undefined,
              icon: opened.icon ?? undefined,
            });
          }}
        />
      )}

      {noting && (
        <PriceNoteModal
          initial={noting}
          products={all.map((i) => i.name)}
          categories={categories}
          onClose={() => setNoting(null)}
          onSaved={() => {
            setNoting(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

/** One item's numbers and every price paid or noted for it. */
function PurchaseModal({
  item,
  onClose,
  onNote,
  onRemoveNote,
}: {
  item: Purchase;
  onClose: () => void;
  onNote: () => void;
  onRemoveNote: (id: string) => void;
}) {
  const { format } = useCurrency();
  const due = dueText(item);
  const stats = [
    { label: 'Last price', value: format(item.lastPrice) },
    { label: 'Average', value: format(item.avgPrice) },
    ...(item.cheapest ? [{ label: 'Cheapest', value: format(item.cheapest.unitPrice) }] : []),
    ...(item.due
      ? [
          {
            label: 'You buy it every',
            value: `${item.due.everyDays} day${item.due.everyDays === 1 ? '' : 's'}`,
          },
        ]
      : []),
  ];

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={item.name}
      description={[item.unit, item.category].filter(Boolean).join(', ') || undefined}
      size="lg"
    >
      <div className="space-y-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        {due && item.due && (
          <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">
            {due}. Expected around {shortDate(item.due.nextDate)}.
          </p>
        )}
        <section aria-labelledby="purchase-history">
          <h3 id="purchase-history" className="mb-1 text-sm font-semibold text-foreground">
            Price history
          </h3>
          <ul className="max-h-80 divide-y divide-border overflow-y-auto overscroll-contain">
            {item.history.map((h, i) => {
              const cheapest =
                item.cheapest &&
                h.unitPrice === item.cheapest.unitPrice &&
                h.date === item.cheapest.date;
              return (
                <li
                  key={h.noteId ?? `${h.date}-${i}`}
                  className="flex min-h-14 items-center gap-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">
                      {place(h.merchant, h.location) || 'Unknown shop'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {shortDate(h.date)}
                      {h.seen ? ', price noted' : h.quantity !== 1 && `, quantity ${h.quantity}`}
                    </p>
                  </div>
                  {cheapest && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                      Cheapest
                    </span>
                  )}
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {format(h.unitPrice)}
                  </span>
                  {h.noteId && (
                    <button
                      type="button"
                      aria-label={`Remove price noted on ${shortDate(h.date)}`}
                      onClick={() => onRemoveNote(h.noteId!)}
                      className="-mr-2 rounded-md p-2.5 text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onNote}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Note a price for this
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** Remember a price without buying, e.g. seen in a shop, to compare later. */
function PriceNoteModal({
  initial,
  products,
  categories,
  onClose,
  onSaved,
}: {
  initial: Partial<PriceNoteInput>;
  products: string[];
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const save = useMutation({
    mutationFn: (note: PriceNoteInput) => analyticsApi.addPriceNote(note),
    onSuccess: () => {
      toast.success('Price noted');
      onSaved();
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || 'Could not save the price'),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? '').trim() || undefined;
    save.mutate({
      product: text('product')!,
      price: Number(f.get('price')),
      quantity: Number(f.get('quantity')) || 1,
      unit: text('unit'),
      merchant: text('merchant'),
      location: text('location'),
      category: text('category'),
      icon: initial.icon,
      notedOn: text('notedOn'),
    });
  };

  const field = 'space-y-1';
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Note a price"
      description="Not a purchase: just to remember and compare."
      size="md"
    >
      <form onSubmit={submit} className="space-y-3">
        <div className={field}>
          <Label htmlFor="pn-product">Item</Label>
          <Input
            id="pn-product"
            name="product"
            required
            maxLength={200}
            defaultValue={initial.product}
            list="pn-products"
            placeholder="Amul Taaza Milk 1L"
          />
          <datalist id="pn-products">
            {products.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className={field}>
            <Label htmlFor="pn-price">Price</Label>
            <Input
              id="pn-price"
              name="price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className={field}>
            <Label htmlFor="pn-qty">Qty</Label>
            <Input
              id="pn-qty"
              name="quantity"
              type="number"
              min="0.01"
              step="any"
              defaultValue={1}
            />
          </div>
          <div className={field}>
            <Label htmlFor="pn-unit">Size</Label>
            <Input
              id="pn-unit"
              name="unit"
              maxLength={40}
              defaultValue={initial.unit}
              placeholder="1 L"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className={field}>
            <Label htmlFor="pn-shop">Shop</Label>
            <Input id="pn-shop" name="merchant" maxLength={255} placeholder="DMart" />
          </div>
          <div className={field}>
            <Label htmlFor="pn-place">Place</Label>
            <Input id="pn-place" name="location" maxLength={255} placeholder="Baner, Pune" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className={field}>
            <Label htmlFor="pn-category">Category</Label>
            <Input
              id="pn-category"
              name="category"
              maxLength={100}
              defaultValue={initial.category}
              list="pn-categories"
            />
            <datalist id="pn-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className={field}>
            <Label htmlFor="pn-date">Date</Label>
            <Input
              id="pn-date"
              name="notedOn"
              type="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
