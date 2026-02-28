import { ArrowUpRight, ArrowDownRight, DollarSign } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrency } from '@/hooks/useCurrency';
import type { CashFlowData as ApiCashFlowData } from '@/types/api.types';

interface CashFlowData extends ApiCashFlowData {
  month?: string;
  net?: number;
}

interface Props {
  data?: CashFlowData[];
  config?: Record<string, any>;
}

export function CashFlowWidget({ data = [], config }: Props) {
  const { symbol } = useCurrency();
  const latestMonth = data[data.length - 1];
  const netCashFlow = Number(latestMonth?.net) || 0;
  const isPositive = netCashFlow >= 0;

  return (
    <div className="rounded-card border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-foreground">{config?.title || 'Cash Flow'}</h3>
        <DollarSign className="h-5 w-5 text-primary" />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="p-3 bg-success/10 rounded-card">
          <div className="flex items-center gap-2 mb-1">
            <ArrowUpRight className="h-4 w-4 text-success" />
            <span className="text-xs text-muted-foreground">Income</span>
          </div>
          <p className="text-lg font-bold text-success">
            {symbol()}
            {(Number(latestMonth?.income) || 0).toFixed(2)}
          </p>
        </div>

        <div className="p-3 bg-error/10 rounded-card">
          <div className="flex items-center gap-2 mb-1">
            <ArrowDownRight className="h-4 w-4 text-error" />
            <span className="text-xs text-muted-foreground">Expenses</span>
          </div>
          <p className="text-lg font-bold text-error">
            {symbol()}
            {(Number(latestMonth?.expenses) || 0).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="mb-3 p-3 bg-muted rounded-card">
        <p className="text-xs text-muted-foreground mb-1">Net Cash Flow</p>
        <p className={`text-xl font-bold ${isPositive ? 'text-success' : 'text-error'}`}>
          {isPositive ? '+' : ''}
          {symbol()}
          {netCashFlow.toFixed(2)}
        </p>
      </div>

      {data.length > 0 && (
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--error))'}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--error))'}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="net"
                stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--error))'}
                fillOpacity={1}
                fill="url(#colorNet)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {data.length === 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">No cash flow data available</p>
        </div>
      )}
    </div>
  );
}
