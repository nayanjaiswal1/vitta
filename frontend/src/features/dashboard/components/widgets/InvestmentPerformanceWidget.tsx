import { TrendingUp, TrendingDown } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import type { Portfolio } from '@/types/api.types';

interface InvestmentData {
  totalInvested?: number;
  currentValue?: number;
  totalReturn?: number;
  returnPercentage?: number;
  dayChange?: number;
  dayChangePercentage?: number;
}

interface Props {
  data?: Partial<Portfolio> & InvestmentData;
  config?: Record<string, any>;
}

export function InvestmentPerformanceWidget({ data, config }: Props) {
  const { symbol } = useCurrency();
  const invested = Number(data?.totalInvested) || 0;
  const currentValue = Number(data?.currentValue) || 0;
  const totalReturn = Number(data?.totalReturn) || 0;
  const returnPercentage = Number(data?.returnPercentage) || 0;
  const dayChange = Number(data?.dayChange) || 0;
  const dayChangePercentage = Number(data?.dayChangePercentage) || 0;

  const isPositive = totalReturn >= 0;
  const isDayPositive = dayChange >= 0;

  return (
    <div className="rounded-card border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-foreground">
          {config?.title || 'Investment Performance'}
        </h3>
        {isPositive ? (
          <TrendingUp className="h-5 w-5 text-success" />
        ) : (
          <TrendingDown className="h-5 w-5 text-error" />
        )}
      </div>

      <div className="mb-4">
        <p className="text-sm text-muted-foreground">Portfolio Value</p>
        <p className="text-2xl font-bold text-foreground">
          {symbol()}
          {currentValue.toFixed(2)}
        </p>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between p-2 bg-muted rounded-card">
          <span className="text-sm text-muted-foreground">Total Invested</span>
          <span className="text-sm font-semibold text-foreground">
            {symbol()}
            {invested.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between p-2 bg-muted rounded-card">
          <span className="text-sm text-muted-foreground">Total return</span>
          <div className="text-right">
            <p
              className={`text-sm font-semibold ${isPositive ? 'text-success' : 'text-error'}`}
            >
              {isPositive ? '+' : ''}
              {symbol()}
              {totalReturn.toFixed(2)}
            </p>
            <p className={`text-xs ${isPositive ? 'text-success' : 'text-error'}`}>
              {isPositive ? '+' : ''}
              {returnPercentage.toFixed(2)}%
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between p-2 bg-muted rounded-card">
          <span className="text-sm text-muted-foreground">Today's Change</span>
          <div className="text-right">
            <p
              className={`text-sm font-semibold ${isDayPositive ? 'text-success' : 'text-error'}`}
            >
              {isDayPositive ? '+' : ''}
              {symbol()}
              {dayChange.toFixed(2)}
            </p>
            <p className={`text-xs ${isDayPositive ? 'text-success' : 'text-error'}`}>
              {isDayPositive ? '+' : ''}
              {dayChangePercentage.toFixed(2)}%
            </p>
          </div>
        </div>
      </div>

      {currentValue === 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">No investment data available</p>
        </div>
      )}
    </div>
  );
}
