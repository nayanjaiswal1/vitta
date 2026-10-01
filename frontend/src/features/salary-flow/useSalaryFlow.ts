import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';

/**
 * `month` is YYYY-MM; without it the server picks the current month (last month during the
 * first few days), and without
 * `accountId` the account that got the most income.
 */
export function useSalaryFlow(month?: string, accountId?: string) {
  return useQuery({
    queryKey: queryKeys.analytics.salaryFlow(month, accountId),
    queryFn: () => analyticsApi.getSalaryFlow({ month, accountId }),
  });
}

/** Formats amounts in the salary account's currency. */
export function useMoney(currency: string) {
  const { formatLocale } = useCurrency();
  return (amount: number) => formatLocale(amount, currency as CurrencyCode);
}
