import { useCurrency } from '@/hooks/useCurrency';
import type { PortfolioSummary } from '@/types/api.types';

interface Props {
  data: PortfolioSummary;
  config?: Record<string, any>;
}

export function InvestmentPerformanceWidget({ data, config }: Props) {
  const { formatLocale: money } = useCurrency();
  const { totalInvestments, totalInvested, totalCurrent, totalReturns, overallReturnPercentage } =
    data.summary;
  const sign = totalReturns > 0 ? '+' : '';

  return (
    <div className="flex h-full flex-col p-4">
      <h3 className="text-base font-semibold">{config?.title || 'Investment Performance'}</h3>

      {totalInvestments === 0 ? (
        <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
          No investments yet
        </p>
      ) : (
        <>
          <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
            {money(totalCurrent)}
          </p>
          <p className="text-xs text-muted-foreground">Portfolio value</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Invested</dt>
              <dd className="font-semibold tabular-nums">{money(totalInvested)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Return</dt>
              <dd
                className={`font-semibold tabular-nums ${totalReturns >= 0 ? 'text-success' : 'text-error'}`}
              >
                {sign}
                {money(totalReturns)} ({sign}
                {overallReturnPercentage.toFixed(1)}%)
              </dd>
            </div>
          </dl>
        </>
      )}
    </div>
  );
}
