/**
 * UI utility functions for common patterns
 */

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
 * Format currency amount
 */
export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Format date
 */
export const formatDate = (date: string | Date, format: 'short' | 'long' = 'short'): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (format === 'long') {
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
  return d.toLocaleDateString('en-US');
};

/**
 * Calculate percentage
 */
export const calculatePercentage = (value: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
};
