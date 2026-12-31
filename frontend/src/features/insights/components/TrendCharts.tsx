import { CategoryTrend } from '../types/insights.types';
import { useCurrency } from '@/hooks/useCurrency';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system';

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
        <Table compact className="w-full text-sm">
          <TableHeader className="text-xs text-muted-foreground">
            <TableRow className="border-b border-border">
              <TableHead className="py-1.5 text-left font-normal">Category</TableHead>
              <TableHead className="py-1.5 text-right font-normal">This month</TableHead>
              <TableHead className="py-1.5 text-right font-normal">Last month</TableHead>
              <TableHead className="hidden py-1.5 text-right font-normal sm:table-cell">
                3-mo avg
              </TableHead>
              <TableHead className="py-1.5 text-right font-normal">Change</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border tabular-nums">
            {top.map((t) => (
              <TableRow key={t.category}>
                <TableCell className="max-w-[10rem] truncate py-1.5 text-foreground">
                  {t.category}
                </TableCell>
                <TableCell className="py-1.5 text-right text-foreground">
                  {format(t.currentMonth)}
                </TableCell>
                <TableCell className="py-1.5 text-right text-muted-foreground">
                  {format(t.lastMonth)}
                </TableCell>
                <TableCell className="hidden py-1.5 text-right text-muted-foreground sm:table-cell">
                  {format(t.threeMonthAvg)}
                </TableCell>
                <TableCell
                  className={`py-1.5 text-right text-xs ${
                    t.trend === 'increasing'
                      ? 'text-destructive'
                      : t.trend === 'decreasing'
                        ? 'text-success'
                        : 'text-muted-foreground'
                  }`}
                >
                  {t.trend === 'stable'
                    ? '-'
                    : `${t.changePercentage > 0 ? '+' : ''}${t.changePercentage.toFixed(0)}%`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
