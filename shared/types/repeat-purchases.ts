export interface RepeatPurchaseBuy {
  date: string;
  unitPrice: number;
  merchant: string | null;
}

/** Something bought on two or more different days, with when it is likely needed next. */
export interface RepeatPurchase {
  key: string;
  name: string;
  merchant: string | null;
  timesBought: number;
  firstDate: string;
  lastDate: string;
  /** Typical days between purchases (median of the gaps). */
  everyDays: number;
  nextDate: string;
  /** Negative = overdue. */
  daysUntil: number;
  status: 'overdue' | 'soon' | 'later';
  lastPrice: number;
  avgPrice: number;
  /** Last price vs the average of the earlier ones, in percent (0 when there is no earlier one). */
  priceChangePct: number;
  /** Newest first, at most 6. */
  history: RepeatPurchaseBuy[];
}

export interface RepeatPurchases {
  currency: string;
  items: RepeatPurchase[];
}
