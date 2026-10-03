import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCurrency } from '@/hooks/useCurrency';
import { formatValue, humanize, pickReportChart } from '../config/reportMeta';

const SERIES_COLORS = ['hsl(var(--primary))', 'hsl(var(--muted-foreground))'];
const BAR_HEIGHT = 32;

const compact = (v: number) => Intl.NumberFormat(undefined, { notation: 'compact' }).format(v);

/** One chart for any report: paired series side by side, otherwise the top amounts ranked. */
export default function ReportChart({ rows }: { rows: Record<string, unknown>[] }) {
  const { formatLocale } = useCurrency();
  const chart = pickReportChart(rows);
  if (!chart) return null;

  const data = chart.rows.map((row) => ({
    ...row,
    [chart.label]: formatValue(chart.label, row[chart.label], formatLocale),
  }));
  const money = (v: number) => formatLocale(v);

  return (
    <section className="rounded-lg border p-4">
      <div style={{ height: chart.ranked ? data.length * BAR_HEIGHT + 24 : 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          {chart.ranked ? (
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={compact} />
              <YAxis
                type="category"
                dataKey={chart.label}
                tickLine={false}
                axisLine={false}
                width={120}
              />
              <Tooltip formatter={money} />
              <Bar
                dataKey={chart.series[0]}
                name={humanize(chart.series[0])}
                fill={SERIES_COLORS[0]}
                radius={[0, 4, 4, 0]}
                maxBarSize={20}
              />
            </BarChart>
          ) : (
            <BarChart data={data} barGap={2}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey={chart.label} tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={compact} />
              <Tooltip formatter={money} />
              <Legend iconType="circle" iconSize={8} />
              {chart.series.map((key, i) => (
                <Bar
                  key={key}
                  dataKey={key}
                  name={humanize(key)}
                  fill={SERIES_COLORS[i]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
