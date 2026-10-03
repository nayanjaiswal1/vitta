import { SavingsOpportunity } from '../types/insights.types';
import { useCurrency } from '@/hooks/useCurrency';

export function SavingsOpportunities({ opportunities }: { opportunities: SavingsOpportunity[] }) {
  const { format } = useCurrency();
  const total = opportunities.reduce((sum, o) => sum + o.potentialSavings, 0);

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-foreground">Ways to save</h2>
        <span className="text-xs text-muted-foreground">
          up to <span className="font-medium text-success">{format(total)}</span>/month
        </span>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {opportunities.map((o) => (
          <li key={o.id} className="flex gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{o.category}</p>
              <p className="text-xs text-muted-foreground">{o.actionable || o.description}</p>
            </div>
            <span className="shrink-0 text-sm font-medium tabular-nums text-success">
              {format(o.potentialSavings)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
