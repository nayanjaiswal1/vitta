import type { Purchase, PurchaseEntry, RepeatKind } from '../../../../shared/types/purchases';

/** A purchased line item, or a price the user noted (`seen`). */
export interface PurchaseLine {
  description: string;
  /** The AI's stable product name; groups the same thing bought at different shops. */
  product?: string | null;
  unit?: string | null;
  icon?: string | null;
  repeat?: string | null;
  /** Category name (the line item's, else the transaction's). */
  category?: string | null;
  amount: number;
  quantity: number;
  /** YYYY-MM-DD */
  date: string;
  merchant: string | null;
  location?: string | null;
  seen?: boolean;
  noteId?: string;
}

const SOON_DAYS = 7;
const HISTORY_SIZE = 10;
const DAY = 86_400_000;

const round2 = (n: number) => Math.round(n * 100) / 100;
const day = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
const isoOf = (days: number) => new Date(days * DAY).toISOString().slice(0, 10);

/** "Amazon — USB  Cable (2)" and "amazon usb cable" are the same thing. */
export const itemKey = (description: string) =>
  description
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Bill charges by name, for items saved before the AI marked them `repeat: 'charge'`. */
const CHARGE_NAME =
  /(^| )(handling|delivery|platform|packaging|packing|convenience|shipping|surge|small cart|service|processing) (fees?|charges?)$|^([csi]|ut)?gst$|^tax(es)?( other charges)?$/;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const mostCommon = (values: (string | null)[]) => {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

/** Newest non-empty text of a field across the group (lines sorted newest first). */
const newestOf = (lines: PurchaseLine[], k: 'product' | 'unit' | 'icon' | 'repeat' | 'category') =>
  lines.find((l) => l[k])?.[k] ?? null;

/**
 * Every product bought (charges like tax and delivery left out) plus noted prices, grouped by
 * the AI's product name (older items without one: by description). Items due soon or overdue
 * come first, then the most recent. `today` is YYYY-MM-DD.
 */
export function buildPurchases(lines: PurchaseLine[], today: string): Purchase[] {
  const byItem = new Map<string, PurchaseLine[]>();
  for (const line of lines) {
    if (line.repeat === 'charge') continue;
    const key = itemKey(line.product || line.description);
    if (!key || CHARGE_NAME.test(key)) continue;
    byItem.set(key, [...(byItem.get(key) ?? []), line]);
  }

  const items: Purchase[] = [];
  for (const [key, unsorted] of byItem) {
    const group = [...unsorted].sort((a, b) => b.date.localeCompare(a.date));
    // Same day + shop + place is one purchase; its unit price is its spend over its quantity.
    const entries = new Map<string, PurchaseEntry>();
    for (const l of group) {
      const id = l.noteId ?? `${l.date}|${l.merchant ?? ''}|${l.location ?? ''}`;
      const e: PurchaseEntry = entries.get(id) ?? {
        date: l.date,
        unitPrice: 0,
        quantity: 0,
        total: 0,
        merchant: l.merchant,
        location: l.location ?? null,
        seen: !!l.seen,
        ...(l.noteId && { noteId: l.noteId }),
      };
      e.total = round2(e.total + l.amount);
      e.quantity += l.quantity || 1;
      e.unitPrice = round2(e.total / e.quantity);
      entries.set(id, e);
    }
    const history = [...entries.values()];
    const buyDates = [...new Set(history.filter((e) => !e.seen).map((e) => e.date))];
    const repeat = newestOf(group, 'repeat') as RepeatKind | null;

    const prices = history.map((e) => e.unitPrice);
    const earlier = prices.slice(1);
    const earlierAvg = earlier.length ? earlier.reduce((a, b) => a + b, 0) / earlier.length : 0;

    let due: Purchase['due'] = null;
    if (repeat !== 'once' && buyDates.length >= 2) {
      const gaps = buyDates.slice(0, -1).map((d, i) => day(d) - day(buyDates[i + 1]));
      const everyDays = Math.max(1, Math.round(median(gaps)));
      const nextDay = day(buyDates[0]) + everyDays;
      const daysUntil = nextDay - day(today);
      due = {
        everyDays,
        nextDate: isoOf(nextDay),
        daysUntil,
        status: daysUntil < 0 ? 'overdue' : daysUntil <= SOON_DAYS ? 'soon' : 'later',
      };
    }

    items.push({
      key,
      name: (newestOf(group, 'product') ?? group[0].description).trim(),
      icon: newestOf(group, 'icon'),
      unit: newestOf(group, 'unit'),
      category: newestOf(group, 'category'),
      repeat,
      merchant: mostCommon(history.map((e) => e.merchant)),
      timesBought: buyDates.length,
      lastDate: history[0].date,
      lastPrice: prices[0],
      avgPrice: round2(prices.reduce((a, b) => a + b, 0) / prices.length),
      priceChangePct: earlierAvg > 0 ? round2(((prices[0] - earlierAvg) / earlierAvg) * 100) : 0,
      cheapest:
        history.length > 1 ? history.reduce((a, b) => (b.unitPrice < a.unitPrice ? b : a)) : null,
      due,
      history: history.slice(0, HISTORY_SIZE),
    });
  }
  // Due soon/overdue first (most overdue on top), then the most recently bought.
  const urgency = (i: Purchase) =>
    i.due && i.due.status !== 'later' ? i.due.daysUntil : Number.MAX_SAFE_INTEGER;
  return items.sort(
    (a, b) =>
      urgency(a) - urgency(b) ||
      b.lastDate.localeCompare(a.lastDate) ||
      b.timesBought - a.timesBought,
  );
}
