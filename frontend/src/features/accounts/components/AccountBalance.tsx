/**
 * AccountBalance - Enterprise currency display with design system
 */

import { memo } from 'react';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';

interface AccountBalanceProps {
  /** Account balance in base currency */
  amount: number;
  /** Optional currency code (e.g., 'EUR', 'GBP') */
  currency?: string;
  /** Display size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Whether to highlight negative balances */
  highlightNegative?: boolean;
  /** Show trend indicator */
  showTrend?: boolean;
  /** Trend percentage (e.g., 5.2 for +5.2%) */
  trendPercent?: number;
  className?: string;
}

/**
 * WCAG AA compliant balance display
 *
 * Typography scale:
 * - sm: 13px/500 (table compact)
 * - md: 14px/600 (default table)
 * - lg: 18px/600 (cards)
 * - xl: 24px/600 (hero)
 */
export const AccountBalance = memo<AccountBalanceProps>(
  ({
    amount,
    currency,
    size = 'md',
    highlightNegative = true,
    showTrend = false,
    trendPercent,
    className = '',
  }) => {
    const { formatLocale } = useCurrency();

    const isNegative = amount < 0;
    const isZero = amount === 0;

    // Design system typography
    const sizeClasses = {
      sm: 'text-[13px] leading-[18px] font-medium',
      md: 'text-[14px] leading-[20px] font-semibold',
      lg: 'text-[18px] leading-[28px] font-semibold',
      xl: 'text-[24px] leading-[32px] font-semibold',
    };

    // Design system colors (WCAG AA)
    const colorClass =
      highlightNegative && isNegative
        ? 'text-destructive'
        : isZero
          ? 'text-muted-foreground'
          : 'text-foreground';

    const formattedAmount = formatLocale(amount, currency as CurrencyCode | undefined);
    const ariaLabel = `Balance: ${formattedAmount}${currency ? ` ${currency}` : ''}`;

    return (
      <div className={className}>
        <div className="flex items-baseline gap-2">
          <div className={`${sizeClasses[size]} ${colorClass}`} aria-label={ariaLabel} role="text">
            {formattedAmount}
          </div>
          {showTrend && trendPercent !== undefined && (
            <span
              className={`text-[12px] leading-[16px] font-medium ${
                trendPercent > 0
                  ? 'text-success'
                  : trendPercent < 0
                    ? 'text-destructive'
                    : 'text-muted-foreground'
              }`}
            >
              {trendPercent > 0 ? '+' : ''}
              {trendPercent.toFixed(1)}%
            </span>
          )}
        </div>
        {currency && currency !== 'USD' && (
          <div className="text-[12px] leading-[16px] font-normal text-muted-foreground mt-1">
            {currency}
          </div>
        )}
      </div>
    );
  },
);

AccountBalance.displayName = 'AccountBalance';
