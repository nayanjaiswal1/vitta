import { describe, expect, it } from 'vitest';
import { formatCurrency, formatCurrencyLocale } from './currency';

describe('currency formatting', () => {
  it('rounds INR to whole rupees with no decimals', () => {
    expect(formatCurrencyLocale(1234.56, 'INR')).toBe('₹1,235');
    expect(formatCurrency(1234.56, 'INR')).toBe('₹1,235');
  });

  it('still shows 2 decimals for other currencies', () => {
    expect(formatCurrencyLocale(1234.5, 'USD')).toBe('$1,234.50');
    expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50');
  });

  it('lets an explicit decimals/option override win over the currency default', () => {
    expect(formatCurrency(1234.567, 'INR', { decimals: 2 })).toBe('₹1,234.57');
    expect(formatCurrency(125000, 'INR')).toBe('₹1,25,000');
    expect(formatCurrency(1500, 'INR', { showSymbol: false, showCode: true })).toBe('1,500 INR');
    expect(formatCurrencyLocale(1234.5, 'INR', { minimumFractionDigits: 2 })).toBe('₹1,234.50');
  });
});
