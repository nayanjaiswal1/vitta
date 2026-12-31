import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/design-system';
import { toDate } from '@/features/salary-flow/month';

interface NetWorthData {
  /** YYYY-MM */
  month: string;
  assets: number;
  liabilities: number;
  netWorth: number;
}

interface Props {
  data?: NetWorthData[];
  config?: Record<string, any>;
}

const monthLabel = (month: string) => format(toDate(month), 'MMM yy');

export function NetWorthTrackerWidget({ data = [], config }: Props) {
  const navigate = useNavigate();
  const { formatLocale: money } = useCurrency();

  const latest = data[data.length - 1];
  const previous = data[data.length - 2];
  const change = latest && previous ? latest.netWorth - previous.netWorth : 0;

  return (
    <div className="flex h-full flex-col p-4">
      <h3 className="text-base font-semibold">{config?.title || 'Net Worth'}</h3>

      {!latest ? (
        <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
          No net worth history yet
        </p>
      ) : (
        <>
          <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
            {money(latest.netWorth)}
          </p>
          {previous && (
            <p className="text-xs text-muted-foreground">
              {change === 0 ? (
                'No change since last month'
              ) : (
                <>
                  <span
                    className={`font-semibold tabular-nums ${change > 0 ? 'text-success' : 'text-destructive'}`}
                  >
                    {change > 0 && '+'}
                    {money(change)}
                  </span>{' '}
                  since last month
                </>
              )}
            </p>
          )}

          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Assets</dt>
              <dd className="font-semibold tabular-nums">{money(latest.assets)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Liabilities</dt>
              <dd className="font-semibold tabular-nums">{money(latest.liabilities)}</dd>
            </div>
          </dl>

          <div className="mt-3 h-32">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <XAxis dataKey="month" tickFormatter={monthLabel} minTickGap={16} />
                <YAxis
                  width={56}
                  tickCount={3}
                  tickFormatter={(value: number) =>
                    money(value, undefined, { notation: 'compact', maximumFractionDigits: 1 })
                  }
                />
                <Tooltip formatter={(value: number) => money(value)} labelFormatter={monthLabel} />
                <Line
                  type="monotone"
                  dataKey="netWorth"
                  name="Net worth"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/analytics')}
        className="mt-auto w-full text-primary"
      >
        View net worth report
      </Button>
    </div>
  );
}
