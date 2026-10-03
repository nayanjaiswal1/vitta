import { FinancialHealth } from '../types/insights.types';
import { cn } from '@/lib/utils';

const tone = (pct: number) =>
  pct >= 80 ? 'success' : pct >= 60 ? 'info' : pct >= 40 ? 'warning' : 'destructive';

const TEXT = {
  success: 'text-success',
  info: 'text-info',
  warning: 'text-warning',
  destructive: 'text-destructive',
};
const BG = {
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
};

export function FinancialHealthScore({ health }: { health: FinancialHealth }) {
  const { breakdown, trend, recommendations = [] } = health;
  const parts = breakdown
    ? [
        { label: 'Savings rate', ...breakdown.savingsRate },
        { label: 'Budgets kept', ...breakdown.budgetAdherence },
        { label: 'Spending vs income', ...breakdown.expenseRatio },
        { label: 'Stability', ...breakdown.stability },
      ]
    : [];

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold text-foreground">Financial health</h2>
      <div className="mt-2 flex items-baseline gap-2">
        <span className={cn('text-3xl font-semibold tabular-nums', TEXT[tone(health.score)])}>
          {health.score}
        </span>
        <span className="text-sm text-muted-foreground">/ 100</span>
        <span className="ml-auto text-xs capitalize text-muted-foreground">
          {health.status?.replace('_', ' ')}
          {!!trend?.change && ` · ${trend.change > 0 ? '+' : ''}${trend.change} vs last month`}
        </span>
      </div>

      <ul className="mt-3 space-y-2">
        {parts.map((p) => (
          <li key={p.label}>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{p.label}</span>
              <span className="tabular-nums text-foreground">
                {Math.min(100, Math.max(0, p.value)).toFixed(0)}%
              </span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className={cn('h-full rounded-full', BG[tone(p.score * 4)])}
                style={{ width: `${(p.score / 25) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      {recommendations.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
          {recommendations.slice(0, 3).map((rec) => (
            <li key={rec}>→ {rec}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
