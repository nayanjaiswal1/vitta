import { describe, it, expect } from 'vitest';
import { cn, formatCurrency, formatDate, formatNumber, formatPercentage } from './utils';

describe('cn (className utility)', () => {
  it('should merge class names correctly', () => {
    const result = cn('foo', 'bar');
    expect(result).toBe('foo bar');
  });

  it('should handle conditional classes', () => {
    const isActive = true;
    const isDisabled = false;

    const result = cn('base-class', isActive && 'active-class', isDisabled && 'disabled-class');

    expect(result).toBe('base-class active-class');
  });

  it('should handle empty strings and falsy values', () => {
    const result = cn('foo', '', null, undefined, 'bar');
    expect(result).toBe('foo bar');
  });

  it('should handle arrays', () => {
    const result = cn(['foo', 'bar'], 'baz');
    expect(result).toBe('foo bar baz');
  });

  it('should handle objects', () => {
    const result = cn('foo', { bar: true, baz: false });
    expect(result).toBe('foo bar');
  });

  it('should handle mixed inputs', () => {
    const result = cn('foo', ['bar', 'baz'], { qux: true }, '', null);
    expect(result).toBe('foo bar baz qux');
  });

  it('should merge tailwind classes with conflicts', () => {
    // cn uses tailwind-merge to handle conflicts
    const result = cn('px-4 py-2', 'px-2');
    // tailwind-merge should keep the last value for conflicting classes
    expect(result).toContain('py-2');
  });
});

describe('formatCurrency', () => {
  it('should format USD by default', () => {
    expect(formatCurrency(1234.56)).toBe('$1,234.56');
  });

  it('should format different currencies', () => {
    expect(formatCurrency(1234.56, 'EUR')).toContain('1,234');
    expect(formatCurrency(1234.56, 'GBP')).toContain('1,234');
    // JPY doesn't use decimal places
    expect(formatCurrency(1234.56, 'JPY')).toBe('¥1,235');
  });

  it('should handle zero', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });

  it('should handle negative values', () => {
    expect(formatCurrency(-1234.56)).toBe('-$1,234.56');
  });

  it('should handle large numbers', () => {
    expect(formatCurrency(1000000)).toBe('$1,000,000.00');
  });

  it('should handle small decimal values', () => {
    expect(formatCurrency(0.99)).toBe('$0.99');
  });
});

describe('formatDate', () => {
  it('should format date string in short format', () => {
    const result = formatDate('2024-03-15', 'short');
    expect(result).toMatch(/Mar/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2024/);
  });

  it('should format date string in long format', () => {
    const result = formatDate('2024-03-15', 'long');
    expect(result).toMatch(/March/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2024/);
  });

  it('should format Date object', () => {
    const date = new Date(2024, 2, 15); // March 15, 2024
    const result = formatDate(date, 'short');
    expect(result).toMatch(/Mar/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2024/);
  });

  it('should default to short format', () => {
    const result = formatDate('2024-03-15');
    expect(result).toMatch(/Mar/);
  });

  it('should handle ISO date strings', () => {
    const result = formatDate('2024-01-01T00:00:00.000Z', 'short');
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/1/);
    expect(result).toMatch(/2024/);
  });
});

describe('formatNumber', () => {
  it('should format numbers with commas', () => {
    expect(formatNumber(1234)).toBe('1,234');
  });

  it('should handle zero', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('should handle large numbers', () => {
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  it('should handle small numbers', () => {
    expect(formatNumber(99)).toBe('99');
  });

  it('should handle negative numbers', () => {
    expect(formatNumber(-1234)).toBe('-1,234');
  });

  it('should handle decimal numbers', () => {
    expect(formatNumber(1234.56)).toBe('1,234.56');
  });
});

describe('formatPercentage', () => {
  it('should format percentage with 2 decimals by default', () => {
    expect(formatPercentage(50)).toBe('50.00%');
    expect(formatPercentage(33.333)).toBe('33.33%');
    expect(formatPercentage(100)).toBe('100.00%');
  });

  it('should respect decimal parameter', () => {
    expect(formatPercentage(33.333, 0)).toBe('33%');
    expect(formatPercentage(33.333, 1)).toBe('33.3%');
    expect(formatPercentage(33.333, 3)).toBe('33.333%');
  });

  it('should handle zero', () => {
    expect(formatPercentage(0)).toBe('0.00%');
  });

  it('should handle values over 100', () => {
    expect(formatPercentage(150.5)).toBe('150.50%');
  });

  it('should handle negative values', () => {
    expect(formatPercentage(-25.5)).toBe('-25.50%');
  });

  it('should handle small decimal values', () => {
    expect(formatPercentage(0.123)).toBe('0.12%');
  });
});
