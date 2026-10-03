/**
 * Date-only helpers.
 *
 * Single source of truth for the `date.toISOString().split('T')[0]`
 * pattern previously copy-pasted ~25x across analytics, balance-snapshots,
 * email and chat services.
 */

/**
 * Format a Date as `YYYY-MM-DD` in UTC.
 */
export function toDateOnlyString(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

/**
 * Parse a `YYYY-MM-DD` string back to a UTC-midnight Date.
 * Returns `undefined` for invalid input instead of throwing.
 */
export function parseDateOnlyString(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
