import { TrendingDown, TrendingUp } from 'lucide-react';

export interface KPI {
  label: string;
  current: number;
  previous: number;
  /** Spending: a drop is good news. */
  lowerIsBetter?: boolean;
  /** Value is already a percentage; change is shown in points. */
  percent?: boolean;
}

function KPICard({ kpi, format }: { kpi: KPI; format: (n: number) => string }) {
  const { label, current, previous, lowerIsBetter, percent } = kpi;
  const diff = current - previous;
  const change = percent
    ? `${Math.abs(diff).toFixed(1)} pts`
    : previous
      ? `${Math.abs((diff / Math.abs(previous)) * 100).toFixed(0)}%`
      : null;
  const good = lowerIsBetter ? diff < 0 : diff > 0;
  const Icon = diff >= 0 ? TrendingUp : TrendingDown;

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
        {percent ? `${current.toFixed(1)}%` : format(current)}
      </p>
      {change && Math.abs(diff) > 0.005 && (
        <p
          className={`mt-0.5 flex items-center gap-1 text-xs ${good ? 'text-success' : 'text-destructive'}`}
        >
          <Icon className="h-3 w-3" />
          {change}
          <span className="text-muted-foreground">vs previous period</span>
        </p>
      )}
    </div>
  );
}

export function KPICardsGrid({ kpis, format }: { kpis: KPI[]; format: (n: number) => string }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {kpis.map((k) => (
        <KPICard key={k.label} kpi={k} format={format} />
      ))}
    </div>
  );
}
