/**
 * Budget progress thresholds
 */
export const BUDGET_THRESHOLDS = {
  WARNING: 75, // Show yellow color at 75%
  DANGER: 90, // Show red color at 90%
} as const;

/**
 * Get progress color based on percentage spent
 */
export function getBudgetProgressColor(percentage: number): string {
  if (percentage >= BUDGET_THRESHOLDS.DANGER) return 'bg-destructive/10';
  if (percentage >= BUDGET_THRESHOLDS.WARNING) return 'bg-warning/10';
  return 'bg-success/10';
}

/**
 * Get progress text color based on percentage spent
 */
export function getBudgetProgressTextColor(percentage: number): string {
  if (percentage >= BUDGET_THRESHOLDS.DANGER) return 'text-destructive';
  if (percentage >= BUDGET_THRESHOLDS.WARNING) return 'text-warning';
  return 'text-success';
}

/**
 * Format budget period for display
 */
export function formatBudgetPeriod(period: string): string {
  const words = period.split('_');
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/**
 * 0-indexed month names (Jan = 0), matching JS Date's convention used
 * throughout the budgets feature and API.
 */
export const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

/** 0-indexed month number -> lowercase slug for URLs, e.g. 8 -> "september" */
export function monthIndexToSlug(month: number): string {
  return MONTH_NAMES[month] ?? String(month);
}

/** Lowercase URL slug -> 0-indexed month number, e.g. "september" -> 8. Returns -1 if invalid. */
export function monthSlugToIndex(slug: string | undefined): number {
  if (!slug) return -1;
  return MONTH_NAMES.indexOf(slug.toLowerCase() as (typeof MONTH_NAMES)[number]);
}
