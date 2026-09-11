import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Shared hover/focus state for accent-tinted interactive elements (menu items, icon buttons, calendar cells).
// Centralized because bg-accent must always pair with accent-foreground, not brand-foreground.
export const accentInteractive =
  'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground';

// A list page is "genuinely empty" (not just filtered to nothing) when the
// unfiltered/default fetch itself came back with zero rows. Reused by list
// pages to decide whether to hide their search/filter/add toolbar in favor
// of the empty state's own "add first" CTA, so there's only one add button.
export function hasNoDataYet(isLoading: boolean, hasActiveFilters: boolean, count: number) {
  return !isLoading && !hasActiveFilters && count === 0;
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatDate(date: Date | string, format = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (format === 'short') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatPercentage(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`;
}
