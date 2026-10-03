import { AlertTriangle } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import type { InsightsResponse } from '../types/insights.types';

export function Predictions({
  predictions,
}: {
  predictions: NonNullable<InsightsResponse['predictions']>;
}) {
  const { format } = useCurrency();
  const top = (predictions.byCategory ?? []).slice(0, 5);

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-foreground">Next month forecast</h2>
        <span className="text-xs text-muted-foreground">
          {predictions.confidence}% confidence · from last 3 months
        </span>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Likely to spend</p>
          <p className="text-xl font-semibold tabular-nums text-foreground">
            {format(predictions.nextMonthExpenses)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Likely to save</p>
          <p
            className={`text-xl font-semibold tabular-nums ${predictions.expectedSavings >= 0 ? 'text-success' : 'text-destructive'}`}
          >
            {format(predictions.expectedSavings)}
          </p>
        </div>
      </div>

      {top.length > 0 && (
        <ul className="mt-3 divide-y divide-border border-t border-border text-sm">
          {top.map((p) => {
            const change = p.historicalAverage
              ? ((p.predictedAmount - p.historicalAverage) / p.historicalAverage) * 100
              : 0;
            return (
              <li key={p.category} className="flex items-center justify-between py-1.5">
                <span className="truncate text-foreground">{p.category}</span>
                <span className="tabular-nums text-muted-foreground">
                  {format(p.predictedAmount)}
                  {Math.abs(change) >= 1 && (
                    <span
                      className={`ml-2 text-xs ${change > 0 ? 'text-destructive' : 'text-success'}`}
                    >
                      {change > 0 ? '+' : ''}
                      {change.toFixed(0)}%
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {predictions.budgetRisks.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-lg bg-warning/10 p-2 text-xs text-foreground">
          {predictions.budgetRisks.map((risk) => (
            <li key={risk} className="flex gap-1.5">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-warning" />
              {risk}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
