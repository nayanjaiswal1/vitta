import { CategoryTrend } from '../types/insights.types';
import { useCurrency } from '@/hooks/useCurrency';

const TOP_CATEGORIES = 8;

/** Category spending: this month vs last month and the 3-month average, as a table. */
export function TrendCharts({ trends }: { trends: CategoryTrend[] }) {
  const { format } = useCurrency();
  const top = [...trends]
    .sort((a, b) => Math.max(b.currentMonth, b.lastMonth) - Math.max(a.currentMonth, a.lastMonth))
    .slice(0, TOP_CATEGORIES);

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold text-foreground">Category trends</h2>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-1.5 text-left font-normal">Category</th>
              <th className="py-1.5 text-right font-normal">This month</th>
              <th className="py-1.5 text-right font-normal">Last month</th>
              <th className="hidden py-1.5 text-right font-normal sm:table-cell">3-mo avg</th>
              <th className="py-1.5 text-right font-normal">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border tabular-nums">
            {top.map((t) => (
              <tr key={t.category}>
                <td className="max-w-[10rem] truncate py-1.5 text-foreground">{t.category}</td>
                <td className="py-1.5 text-right text-foreground">{format(t.currentMonth)}</td>
                <td className="py-1.5 text-right text-muted-foreground">{format(t.lastMonth)}</td>
                <td className="hidden py-1.5 text-right text-muted-foreground sm:table-cell">
                  {format(t.threeMonthAvg)}
                </td>
                <td
                  className={`py-1.5 text-right text-xs ${
                    t.trend === 'increasing'
                      ? 'text-destructive'
                      : t.trend === 'decreasing'
                        ? 'text-success'
                        : 'text-muted-foreground'
                  }`}
                >
                  {t.trend === 'stable'
                    ? '—'
                    : `${t.changePercentage > 0 ? '+' : ''}${t.changePercentage.toFixed(0)}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
