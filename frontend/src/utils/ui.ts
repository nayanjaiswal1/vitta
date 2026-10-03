/**
 * UI utility functions for common patterns
 */

import {
  formatCurrency as formatCurrencyCanonical,
  formatDate as formatDateCanonical,
} from './formatting';

/**
 * Get icon component for account type
 */
export const getAccountIcon = (type: string) => {
  const icons = {
    bank: 'Banknote',
    card: 'CreditCard',
    wallet: 'Wallet',
    cash: 'DollarSign',
  };
  return icons[type as keyof typeof icons] || 'Wallet';
};

/**
 * Get color class for account type (using semantic tokens)
 */
export const getAccountTypeColor = (type: string): string => {
  const colors: Record<string, string> = {
    bank: 'bg-primary',
    card: 'bg-secondary',
    wallet: 'bg-success',
    cash: 'bg-warning',
  };
  return colors[type] || 'bg-muted';
};

/**
 * Get color class for transaction type (using semantic tokens)
 */
export const getTransactionTypeColor = (type: string): string => {
  return type === 'income' ? 'text-success bg-success/10' : 'text-destructive bg-destructive/10';
};

/**
 * Get badge color for budget status (using semantic tokens)
 */
export const getBudgetStatusColor = (spent: number, total: number): string => {
  const percentage = (spent / total) * 100;
  if (percentage >= 100) return 'bg-destructive';
  if (percentage >= 80) return 'bg-warning';
  if (percentage >= 50) return 'bg-primary';
  return 'bg-success';
};

/**
 * Format currency amount.
 * Delegates to the canonical `utils/formatting` implementation to avoid
 * duplicate Intl logic; explicit en-US preserves this helper's legacy default.
 */
export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return formatCurrencyCanonical(amount, currency, 'en-US');
};

/**
 * Format date.
 * Delegates to the canonical `utils/formatting` implementation.
 */
export const formatDate = (date: string | Date, format: 'short' | 'long' = 'short'): string => {
  return formatDateCanonical(
    date,
    'en-US',
    format === 'long'
      ? { year: 'numeric', month: 'long', day: 'numeric' }
      : { year: 'numeric', month: 'short', day: 'numeric' },
  );
};

/**
 * Calculate percentage
 */
export const calculatePercentage = (value: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
};
