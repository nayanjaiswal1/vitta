import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  ChevronDown,
  MapPin,
  Plus,
  ShoppingBasket,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Purchase } from '@shared/types/purchases';
import { analyticsApi, type PriceNoteInput } from '@services/api/analytics.api';
import { queryKeys } from '@/lib/queryKeys';
import { getMerchantLogo } from '@/lib/brand-logos';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { useCurrency } from '@/hooks/useCurrency';
import { PageTitle } from '@/components/ui/PageTitle';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card, Input, Label, Modal, QueryBoundary, cn } from '@/design-system';

type Filter = 'all' | 'due';
const ALL = '';

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const place = (merchant: string | null, location: string | null) =>
  [merchant, location].filter(Boolean).join(' · ');

/** Only when it matters: overdue or due within a week. */
const dueChip = (item: Purchase) => {
  if (!item.due || item.due.status === 'later') return null;
  const n = Math.abs(item.due.daysUntil);
  const days = `${n} day${n === 1 ? '' : 's'}`;
  return {
    text:
      item.due.daysUntil < 0
        ? `Overdue ${days}`
        : item.due.daysUntil === 0
          ? 'Due today'
          : `Due in ${days}`,
    style:
      item.due.status === 'overdue'
        ? 'bg-destructive/10 text-destructive'
        : 'bg-warning/10 text-warning',
  };
};

/** Everything bought (and prices noted), across shops and places. */
export default function PurchasesPage() {
  useSetPageTitle('Purchases');
  const { format } = useCurrency();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('all');
  const [category, setCategory] = useState(ALL);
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

  const categories = useMemo(
    () => [...new Set(all.map((i) => i.category).filter((c): c is string => !!c))].sort(),
    [all],
  );
  const isDue = (i: Purchase) => !!dueChip(i);
  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter(
      (i) =>
        (filter === 'all' || isDue(i)) &&
        (category === ALL || i.category === category) &&
        (!term ||
          [i.name, i.merchant, ...i.history.map((h) => h.location)]
            .join(' ')
            .toLowerCase()
            .includes(term)),
    );
  }, [all, filter, category, search]);
  const dueCount = all.filter(isDue).length;

  return (
    <div className="space-y-4">
      <PageTitle
        title="Purchases"
        description="What you buy, where, and for how much"
        actions={
          <Button size="sm" onClick={() => setNoting({})}>
            <Plus className="h-4 w-4" /> Note a price
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', 'All'],
            ['due', 'Due soon'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm',
              filter === id ? 'border-primary bg-primary/10 text-primary' : 'border-border',
            )}
          >
            {label}
            {id === 'due' && dueCount > 0 && <span className="ml-1.5 opacity-70">{dueCount}</span>}
          </button>
        ))}
        {categories.length > 0 && (
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
            className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          >
            <option value={ALL}>All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items, shops or places"
          className="w-full sm:ml-auto sm:w-64"
        />
      </div>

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
          <p className="py-10 text-center text-sm text-muted-foreground">Nothing matches.</p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const expanded = open === item.key;
              const last = item.history[0];
              const chip = dueChip(item);
              const Trend = item.priceChangePct < 0 ? TrendingDown : TrendingUp;
              return (
                <Card key={item.key} className="p-0">
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : item.key)}
                    className="flex w-full items-center gap-3 p-3 text-left sm:p-4"
                    aria-expanded={expanded}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <DynamicIcon
                        name={item.icon ?? 'ShoppingBag'}
                        fallback="ShoppingBag"
                        className="h-4 w-4"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-foreground">
                        {item.name}
                        {item.unit && (
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            {item.unit}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        {last.merchant && (
                          <BrandLogo
                            logo={getMerchantLogo(last.merchant)}
                            className="h-4 w-4 p-px"
                            fallback={null}
                          />
                        )}
                        <span className="truncate">
                          {place(last.merchant, last.location) || 'Unknown shop'} ·{' '}
                          {shortDate(last.date)}
                          {item.timesBought > 1 && ` · ${item.timesBought}×`}
                        </span>
                      </span>
                    </span>
                    <span className="text-right">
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
                    {chip && (
                      <span
                        className={cn(
                          'hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:inline',
                          chip.style,
                        )}
                      >
                        {chip.text}
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 transition-transform',
                        expanded && 'rotate-180',
                      )}
                    />
                  </button>

                  {expanded && (
                    <div className="border-t border-border px-3 py-3 text-sm sm:px-4">
                      <p className="mb-2 text-xs text-muted-foreground">
                        {[
                          chip?.text,
                          item.category,
                          `average ${format(item.avgPrice)}`,
                          item.due &&
                            `every ~${item.due.everyDays} days, next ${shortDate(item.due.nextDate)}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <table className="w-full text-left">
                        <thead className="text-xs text-muted-foreground">
                          <tr>
                            <th className="py-1 font-normal">Date</th>
                            <th className="py-1 font-normal">Where</th>
                            <th className="py-1 text-right font-normal">Qty</th>
                            <th className="py-1 text-right font-normal">Each</th>
                            <th className="w-8" />
                          </tr>
                        </thead>
                        <tbody>
                          {item.history.map((h, i) => {
                            const cheapest =
                              item.cheapest &&
                              h.unitPrice === item.cheapest.unitPrice &&
                              h.date === item.cheapest.date;
                            return (
                              <tr
                                key={h.noteId ?? `${h.date}-${i}`}
                                className={cn(cheapest && 'text-success')}
                              >
                                <td className="py-1 whitespace-nowrap">{shortDate(h.date)}</td>
                                <td className="py-1">
                                  <span className="flex items-center gap-1">
                                    {h.location && (
                                      <MapPin className="h-3 w-3 shrink-0 opacity-60" />
                                    )}
                                    <span className="truncate">
                                      {place(h.merchant, h.location) || '—'}
                                    </span>
                                    {h.seen && (
                                      <span className="rounded bg-muted px-1.5 text-[10px] text-muted-foreground">
                                        noted
                                      </span>
                                    )}
                                    {cheapest && (
                                      <span className="text-[10px] font-medium">cheapest</span>
                                    )}
                                  </span>
                                </td>
                                <td className="py-1 text-right">{h.seen ? '' : h.quantity}</td>
                                <td className="py-1 text-right font-medium">
                                  {format(h.unitPrice)}
                                </td>
                                <td className="py-1 text-right">
                                  {h.noteId && (
                                    <button
                                      type="button"
                                      aria-label="Remove noted price"
                                      onClick={() => removeNote.mutate(h.noteId!)}
                                      className="text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        onClick={() =>
                          setNoting({
                            product: item.name,
                            unit: item.unit ?? undefined,
                            category: item.category ?? undefined,
                            icon: item.icon ?? undefined,
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" /> Note a price for this
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </QueryBoundary>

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
