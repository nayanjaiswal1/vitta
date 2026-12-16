import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  formatCurrency as formatCurrencyCanonical,
  formatDate as formatDateCanonical,
  formatNumber as formatNumberCanonical,
  formatPercentage as formatPercentageCanonical,
} from '../utils/formatting';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Shared hover/focus state for accent-tinted interactive elements (menu items, icon buttons, calendar cells).
// Centralized because bg-accent must always pair with accent-foreground, not brand-foreground.
export const accentInteractive =
  'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground';

export const fieldControlClassName = cn(
  'rounded-input border border-input-border bg-input-background text-input-foreground transition-colors',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  'disabled:cursor-not-allowed disabled:bg-input-disabled disabled:opacity-60',
);

export const fieldErrorClassName = 'border-input-error focus-visible:ring-input-error';

// A list page is "genuinely empty" (not just filtered to nothing) when the
// unfiltered/default fetch itself came back with zero rows. Reused by list
// pages to decide whether to hide their search/filter/add toolbar in favor
// of the empty state's own "add first" CTA, so there's only one add button.
export function hasNoDataYet(isLoading: boolean, hasActiveFilters: boolean, count: number) {
  return !isLoading && !hasActiveFilters && count === 0;
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  // Reuse canonical Intl implementation; explicit en-US preserves legacy default.
  return formatCurrencyCanonical(amount, currency, 'en-US');
}

export function formatDate(date: Date | string, format = 'short'): string {
  // Reuse canonical formatter; map legacy short/long presets to Intl options.
  return formatDateCanonical(
    date,
    'en-US',
    format === 'short'
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'long', day: 'numeric', year: 'numeric' },
  );
}

export function formatNumber(num: number): string {
  return formatNumberCanonical(num, 'en-US');
}

export function formatPercentage(value: number, decimals = 2): string {
  return formatPercentageCanonical(value, 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
