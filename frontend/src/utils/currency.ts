/**
 * Currency utility functions
 */

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP' | 'JPY' | 'CNY' | 'AUD' | 'CAD';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  /** Decimal places to display. Defaults to 2 when unset — INR is rounded to whole rupees. */
  decimals?: number;
}

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP' },
  CNY: { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', locale: 'zh-CN' },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU' },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA' },
};

// Default currency - can be changed based on user preference
let defaultCurrency: CurrencyCode = 'INR';

/**
 * Set the default currency for the application
 */
export function setDefaultCurrency(currency: CurrencyCode): void {
  defaultCurrency = currency;
}

/**
 * Get the default currency
 */
export function getDefaultCurrency(): CurrencyCode {
  return defaultCurrency;
}

/**
 * Get currency configuration
 */
export function getCurrencyConfig(currency?: CurrencyCode): CurrencyConfig {
  return CURRENCY_CONFIGS[currency || defaultCurrency];
}

/**
 * Format amount with currency symbol
 * @param amount - The amount to format
 * @param currency - Optional currency code (defaults to user's preferred currency)
 * @param options - Formatting options
 */
export function formatCurrency(
  amount: number,
  currency?: CurrencyCode,
  options: {
    showSymbol?: boolean;
    showCode?: boolean;
    decimals?: number;
  } = {},
): string {
  const { showSymbol = true, showCode = false } = options;

  const config = getCurrencyConfig(currency);
  const decimals = options.decimals ?? config.decimals ?? 2;
  const formattedAmount = amount.toFixed(decimals);

  if (showSymbol && showCode) {
    return `${config.symbol}${formattedAmount} ${config.code}`;
  } else if (showSymbol) {
    return `${config.symbol}${formattedAmount}`;
  } else if (showCode) {
    return `${formattedAmount} ${config.code}`;
  } else {
    return formattedAmount;
  }
}

/**
 * Format amount using Intl.NumberFormat for proper locale formatting
 */
export function formatCurrencyLocale(
  amount: number,
  currency?: CurrencyCode,
  options: Intl.NumberFormatOptions = {},
): string {
  const config = getCurrencyConfig(currency);
  const defaultDecimals = config.decimals ?? 2;
  // Only inject the currency's own min/max default when the caller set neither — filling in
  // just one side independently can produce an invalid min > max pair (e.g. caller passes
  // minimumFractionDigits: 2 with no max, and the currency's own default max is 0 for INR).
  const hasExplicitFractionDigits =
    options.minimumFractionDigits !== undefined || options.maximumFractionDigits !== undefined;

  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.code,
    ...(!hasExplicitFractionDigits && {
      minimumFractionDigits: defaultDecimals,
      maximumFractionDigits: defaultDecimals,
    }),
    ...options,
  }).format(amount);
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency?: CurrencyCode): string {
  return getCurrencyConfig(currency).symbol;
}

/**
 * Parse currency string to number
 */
export function parseCurrency(value: string): number {
  // Remove currency symbols and parse
  const cleaned = value.replace(/[^\d.-]/g, '');
  return parseFloat(cleaned) || 0;
}
