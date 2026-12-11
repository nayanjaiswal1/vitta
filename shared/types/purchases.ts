/** regular = bought again and again; once = one-off; charge = tax/fee (never listed). */
export type RepeatKind = 'regular' | 'once' | 'charge';

/** One time the product was bought, or a price the user only noted (`seen`). */
export interface PurchaseEntry {
  date: string;
  unitPrice: number;
  quantity: number;
  /** What was paid (unitPrice × quantity). */
  total: number;
  merchant: string | null;
  location: string | null;
  /** A price the user noted without buying. */
  seen: boolean;
  /** The price note's id, so it can be removed. */
  noteId?: string;
}

/** Due prediction, only for items not marked "once" and bought on 2+ days. */
export interface PurchaseDue {
  /** Typical days between purchases (median of the gaps). */
  everyDays: number;
  nextDate: string;
  /** Negative = overdue. */
  daysUntil: number;
  status: 'overdue' | 'soon' | 'later';
}

/** A product: every purchase and noted price of it, across shops and places. */
export interface Purchase {
  key: string;
  name: string;
  /** lucide icon name, from the AI. */
  icon: string | null;
  /** Pack size, e.g. "1 L". */
  unit: string | null;
  repeat: RepeatKind | null;
  /** Category name, for filtering. */
  category: string | null;
  /** Shop it is bought from most. */
  merchant: string | null;
  timesBought: number;
  lastDate: string;
  lastPrice: number;
  avgPrice: number;
  /** Last price vs the average of the earlier ones, in percent (0 when there is no earlier one). */
  priceChangePct: number;
  /** Lowest unit price across shops, when there is more than one entry. */
  cheapest: PurchaseEntry | null;
  due: PurchaseDue | null;
  /** Newest first, at most 10. */
  history: PurchaseEntry[];
}

export interface Purchases {
  currency: string;
  items: Purchase[];
}
