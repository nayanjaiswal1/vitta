import { useQuery } from '@tanstack/react-query';
import { budgetsApi } from '@services/api';
import type { UseBudgetByPeriodParams } from '@/types/budget.types';

export function useBudgetByPeriod(year: number, month?: number) {
  const queryKey = month ? ['budgets-by-month', year, month] : ['monthly-summaries', year];

  return useQuery({
    queryKey,
    queryFn: () =>
      month ? budgetsApi.getBudgetsByMonth(year, month) : budgetsApi.getMonthlySummaries(year),
    enabled: !!year,
    staleTime: 5 * 60 * 1000,
  });
}
