import { useQuery } from '@tanstack/react-query';
import { budgetsApi } from '@services/api';

export function useBudgetByPeriod(year: number, month?: number) {
  const hasMonth = month != null;
  const queryKey = hasMonth ? ['budgets-by-month', year, month] : ['monthly-summaries', year];

  return useQuery({
    queryKey,
    queryFn: () =>
      hasMonth ? budgetsApi.getBudgetsByMonth(year, month) : budgetsApi.getMonthlySummaries(year),
    enabled: !!year,
    staleTime: 5 * 60 * 1000,
  });
}
