import { SelectQueryBuilder } from 'typeorm';
import { TRANSACTION_CONSTANTS } from '../../shared/constants/auth.constants';

export const { DEFAULT_LIMIT, MAX_LIMIT } = TRANSACTION_CONSTANTS;

export interface OffsetPaginationOptions {
  limit?: number;
  offset?: number;
}

export interface PagePaginationOptions {
  page?: number;
  limit?: number;
}

/**
 * Clamp a requested limit to [1, MAX_LIMIT], falling back to DEFAULT_LIMIT.
 * Single source of truth for the `Math.min(limit || 50, 1000)` pattern
 * previously copy-pasted across budgets/tags/groups/investments services.
 */
export function clampLimit(requested?: number): number {
  requested = Number(requested);
  if (!requested || !Number.isFinite(requested) || requested <= 0) {
    return DEFAULT_LIMIT;
  }
  return Math.min(Math.floor(requested), MAX_LIMIT);
}

/**
 * Apply offset-style pagination (`take`/`skip`) to a query builder.
 * Replaces repeated `qb.take(...).skip(...)` blocks.
 */
export function applyOffsetPagination<T>(
  qb: SelectQueryBuilder<T>,
  options?: OffsetPaginationOptions,
): SelectQueryBuilder<T> {
  qb.take(clampLimit(options?.limit));
  const offset = Number(options?.offset);
  qb.skip(Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0);
  return qb;
}

/**
 * Apply page-style pagination (`page`/`limit` -> `skip`/`take`) to a query builder.
 * Replaces repeated `const skip = (page - 1) * limit` blocks.
 */
export function applyPagePagination<T>(
  qb: SelectQueryBuilder<T>,
  options?: PagePaginationOptions,
): { qb: SelectQueryBuilder<T>; page: number; limit: number; skip: number } {
  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const limit = clampLimit(options?.limit);
  const skip = (page - 1) * limit;
  qb.take(limit).skip(skip);
  return { qb, page, limit, skip };
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

/**
 * Build a consistent `{ page, limit, total, totalPages, hasNextPage }` meta object.
 */
export function buildPageMeta(page: number, limit: number, total: number): PageMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, totalPages, hasNextPage: page < totalPages };
}
