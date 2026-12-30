import { EntityManager, IsNull } from 'typeorm';
import { Category } from '@database/entities';
import { ITEM_ICON_VOCABULARY } from '../ai/dto/ai.dto';

/**
 * The one place invoice/receipt items become TransactionLineItems. Every ingestion path (document
 * confirm, statement processing, statement sync) calls `buildLineItems`; none keeps its own copy
 * of this logic, and items never end up as text in `notes`.
 */

/**
 * Whether an item is bought again and again (groceries, toiletries, refills), bought once
 * (electronics, furniture), or is not a product at all (tax, delivery, fees). The AI decides.
 */
export const REPEAT_KINDS = ['regular', 'once', 'charge'] as const;
export type RepeatKind = (typeof REPEAT_KINDS)[number];

/** A line item ready for `createCanonicalInManager` / `update` (`lineItems`). */
export interface LineItem {
  description: string;
  amount: number;
  quantity?: number;
  categoryId?: string;
  /** Stable product name, the same every time it is bought ("Amul Taaza Milk 1L"). */
  product?: string;
  /** Pack size or measure ("1 L", "500 g", "1 kg"). */
  unit?: string;
  /** A lucide icon name from ITEM_ICON_VOCABULARY. */
  icon?: string;
  repeat?: RepeatKind;
}

/** A read but not yet resolved item: may carry a category by name. */
export interface LineItemDraft extends LineItem {
  category?: string;
}

export const MAX_LINE_ITEMS = 200;
export const CHARGES_LINE = 'Tax & other charges';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const normalizeName = (name: string) =>
  (name.split('>').pop() ?? name) // a category path ("Food > Dining") matches by its last level
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');

/**
 * Raw items from any source → line items that add up to `total`, with categories resolved.
 *
 * - Accepts any extractor's shape: `{description|name, amount|price|total, quantity|qty,
 *   category|categoryName, categoryId}`; items without a positive amount are dropped.
 * - Category names match the user's own or built-in categories (ignoring case/punctuation);
 *   unknown names are left uncategorised rather than creating categories from imported text.
 * - The transaction's amount is the sum of its line items, so they're fitted to what was
 *   actually charged (see fitLineItemsToTotal).
 */
export async function buildLineItems(
  manager: EntityManager,
  userId: string,
  raw: unknown,
  total: number,
): Promise<LineItem[]> {
  const items = readLineItems(raw);
  if (!items.length) return [];
  const categoryIds = await resolveCategoryNames(
    manager,
    userId,
    items.map((i) => i.category),
  );
  const resolved = items.map(({ category, categoryId, ...rest }): LineItem => {
    const id = categoryId || (category ? categoryIds.get(normalizeName(category)) : undefined);
    return { ...rest, ...(id && { categoryId: id }) };
  });
  return fitLineItemsToTotal(resolved, total);
}

/**
 * Makes items add up to `total`. Items short of it (tax, delivery, tip) get a "Tax & other
 * charges" line; items over it (a discount) are scaled down proportionally, the rounding cent
 * going to the largest item. No items, or a non-positive total, gives no line items.
 */
export function fitLineItemsToTotal(items: LineItem[], total: number): LineItem[] {
  const target = round2(total);
  if (!items.length || !(target > 0)) return [];
  const sum = round2(items.reduce((s, i) => s + i.amount, 0));
  if (Math.abs(sum - target) < 0.005) return items;
  if (sum < target) {
    return [
      ...items,
      { description: CHARGES_LINE, amount: round2(target - sum), repeat: 'charge' as const },
    ];
  }
  const scaled = items.map((i) => ({ ...i, amount: round2((i.amount * target) / sum) }));
  const largest = scaled.reduce((a, b) => (b.amount > a.amount ? b : a));
  largest.amount = round2(largest.amount + target - scaled.reduce((s, i) => s + i.amount, 0));
  return scaled.filter((i) => i.amount >= 0.01);
}

/** Reads items in any extractor's shape; ones without a positive amount are dropped. */
export function readLineItems(raw: unknown): LineItemDraft[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_LINE_ITEMS).flatMap((item, index): LineItemDraft[] => {
    if (!item || typeof item !== 'object') return [];
    const i = item as Record<string, unknown>;
    const amount = Math.abs(Number(i.amount ?? i.price ?? i.total));
    if (!Number.isFinite(amount) || amount < 0.01) return [];
    const quantity = Number(i.quantity ?? i.qty);
    const category = text(i.category ?? i.categoryName, 120);
    const product = text(i.product, 200);
    const unit = text(i.unit, 40);
    const icon = ICONS.has(String(i.icon)) ? String(i.icon) : undefined;
    const repeat = REPEAT_KINDS.find((k) => k === i.repeat);
    return [
      {
        description: text(String(i.description ?? i.name ?? ''), 500) || `Item ${index + 1}`,
        amount: round2(amount),
        ...(Number.isFinite(quantity) && quantity > 0 && { quantity }),
        ...(typeof i.categoryId === 'string' &&
          UUID_RE.test(i.categoryId) && {
            categoryId: i.categoryId,
          }),
        ...(category && { category }),
        ...(product && { product }),
        ...(unit && { unit }),
        ...(icon && { icon }),
        ...(repeat && { repeat }),
      },
    ];
  });
}

const ICONS = new Set<string>(ITEM_ICON_VOCABULARY);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** The columns a line item is saved with besides description/amount/category/order. */
export const lineItemDetails = (item: LineItem) => ({
  ...(item.quantity && { quantity: String(item.quantity) }),
  product: item.product ?? null,
  unit: item.unit ?? null,
  icon: item.icon ?? null,
  repeat: item.repeat ?? null,
});

async function resolveCategoryNames(
  manager: EntityManager,
  userId: string,
  names: (string | undefined)[],
): Promise<Map<string, string>> {
  const wanted = new Set(names.filter((n): n is string => !!n).map(normalizeName));
  const ids = new Map<string, string>();
  if (!wanted.size) return ids;
  const categories = await usableCategories(manager, userId);
  // Built-ins first so the user's own category with the same name overwrites them.
  for (const c of [...categories].sort((a, b) => Number(!!a.userId) - Number(!!b.userId))) {
    const key = normalizeName(c.name);
    if (wanted.has(key)) ids.set(key, c.id);
  }
  return ids;
}

/** Category names items can be filed under — offered to the AI so its names match. */
export async function itemCategoryNames(manager: EntityManager, userId: string): Promise<string[]> {
  const categories = await usableCategories(manager, userId);
  return [...new Set(categories.map((c) => c.name))].sort((a, b) => a.localeCompare(b));
}

function usableCategories(manager: EntityManager, userId: string) {
  return manager.getRepository(Category).find({
    where: [
      { userId, isArchived: false },
      { userId: IsNull(), isArchived: false },
    ],
    select: { id: true, name: true, userId: true },
  });
}
