import { format, parseISO } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrency } from '@/hooks/useCurrency';
import type { CashFlowData as ApiCashFlowData } from '@/types/api.types';

interface Props {
  data?: ApiCashFlowData[];
  config?: Record<string, any>;
}

const day = (iso: string) => format(parseISO(iso), 'd MMM');

export function CashFlowWidget({ data = [], config }: Props) {
  const { formatLocale: money } = useCurrency();
  const income = data.reduce((sum, d) => sum + (Number(d.income) || 0), 0);
  const expenses = data.reduce((sum, d) => sum + (Number(d.expenses) || 0), 0);
  const net = income - expenses;
  const color = net >= 0 ? 'hsl(var(--success))' : 'hsl(var(--error))';

  return (
    <div className="flex h-full flex-col p-4">
      <h3 className="text-base font-semibold">{config?.title || 'Cash Flow'}</h3>

      {data.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-6 text-center text-sm text-muted-foreground">
          No income or spending this month
        </p>
      ) : (
        <>
          <p
            className={`mt-1 text-xl font-bold tracking-tight tabular-nums ${net >= 0 ? 'text-success' : 'text-error'}`}
          >
            {net > 0 && '+'}
            {money(net)}
          </p>
          <p className="text-xs text-muted-foreground">
            {money(income)} in, {money(expenses)} out
          </p>

          <div className="mt-4 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <XAxis dataKey="date" tickFormatter={day} minTickGap={24} />
                <YAxis
                  width={56}
                  tickCount={3}
                  tickFormatter={(value: number) =>
                    money(value, undefined, { notation: 'compact', maximumFractionDigits: 1 })
                  }
                />
                <Tooltip formatter={(value: number) => money(value)} labelFormatter={day} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Net so far"
                  stroke={color}
                  fill={color}
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
