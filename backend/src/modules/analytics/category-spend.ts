import type { Transaction } from '@database/entities';

export interface CategorySpend {
  name: string;
  /** The category's lucide icon name and colour, for the UI. */
  icon: string | null;
  color: string | null;
  amount: number;
  count: number;
}

/**
 * Adds a transaction to per-category totals. A transaction with line items counts each item
 * under its own category instead of lumping the whole amount under the transaction's one
 * category, so split/multi-item purchases land where they belong.
 */
export function addCategorySpend(map: Map<string, CategorySpend>, transaction: Transaction) {
  const entries = transaction.lineItems?.length
    ? transaction.lineItems.map((item) => ({
        id: item.categoryId,
        category: item.category,
        amount: Number(item.amount),
      }))
    : [
        {
          id: transaction.categoryId,
          category: transaction.category,
          amount: Number(transaction.amount),
        },
      ];

  for (const entry of entries) {
    const key = entry.id || 'uncategorized';
    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        name: entry.category?.name || 'Uncategorized',
        icon: entry.category?.icon ?? null,
        color: entry.category?.color ?? null,
        amount: 0,
        count: 0,
      };
      map.set(key, bucket);
    }
    bucket.amount += entry.amount;
    bucket.count += 1;
  }
}
