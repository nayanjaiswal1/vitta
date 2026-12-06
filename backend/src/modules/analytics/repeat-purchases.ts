import type { RepeatPurchase } from '../../../../shared/types/repeat-purchases';

export interface PurchaseLine {
  description: string;
  amount: number;
  quantity: number;
  /** YYYY-MM-DD */
  date: string;
  merchant: string | null;
}

const SOON_DAYS = 7;
const HISTORY_SIZE = 6;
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

/**
 * Items bought again and again, ordered by when they are next needed (overdue first).
 * Two purchases on the same day are one purchase; an item must be bought on at least two
 * different days to count. `today` is YYYY-MM-DD.
 */
export function buildRepeatPurchases(lines: PurchaseLine[], today: string): RepeatPurchase[] {
  const byItem = new Map<string, PurchaseLine[]>();
  for (const line of lines) {
    const key = itemKey(line.description);
    if (!key) continue;
    byItem.set(key, [...(byItem.get(key) ?? []), line]);
  }

  const items: RepeatPurchase[] = [];
  for (const [key, group] of byItem) {
    // One entry per day, newest first; the unit price is the day's spend over its quantity.
    const perDay = new Map<string, { spend: number; qty: number; merchant: string | null }>();
    for (const l of group) {
      const d = perDay.get(l.date) ?? { spend: 0, qty: 0, merchant: l.merchant };
      d.spend += l.amount;
      d.qty += l.quantity || 1;
      perDay.set(l.date, d);
    }
    if (perDay.size < 2) continue;

    const dates = [...perDay.keys()].sort().reverse();
    const history = dates.map((date) => {
      const d = perDay.get(date)!;
      return { date, unitPrice: round2(d.spend / d.qty), merchant: d.merchant };
    });
    const gaps = dates.slice(0, -1).map((d, i) => day(d) - day(dates[i + 1]));
    const everyDays = Math.max(1, Math.round(median(gaps)));
    const nextDay = day(dates[0]) + everyDays;
    const daysUntil = nextDay - day(today);
    const earlier = history.slice(1).map((h) => h.unitPrice);
    const earlierAvg = earlier.reduce((a, b) => a + b, 0) / earlier.length;
    const newest = group.filter((l) => l.date === dates[0]).at(-1)!;

    items.push({
      key,
      name: newest.description.trim(),
      merchant: mostCommon(group.map((l) => l.merchant)),
      timesBought: dates.length,
      firstDate: dates.at(-1)!,
      lastDate: dates[0],
      everyDays,
      nextDate: isoOf(nextDay),
      daysUntil,
      status: daysUntil < 0 ? 'overdue' : daysUntil <= SOON_DAYS ? 'soon' : 'later',
      lastPrice: history[0].unitPrice,
      avgPrice: round2(history.reduce((a, h) => a + h.unitPrice, 0) / history.length),
      priceChangePct:
        earlierAvg > 0 ? round2(((history[0].unitPrice - earlierAvg) / earlierAvg) * 100) : 0,
      history: history.slice(0, HISTORY_SIZE),
    });
  }
  return items.sort((a, b) => a.daysUntil - b.daysUntil || b.timesBought - a.timesBought);
}
