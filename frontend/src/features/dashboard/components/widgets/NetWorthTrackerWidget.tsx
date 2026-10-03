import { TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface NetWorthData {
  month: string;
  assets: number;
  liabilities: number;
  netWorth: number;
}

interface Props {
  data?: NetWorthData[];
  config?: Record<string, any>;
}

export function NetWorthTrackerWidget({ data = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol, format } = useCurrency();

  const latestData = data[data.length - 1];
  const previousData = data[data.length - 2];

  const currentNetWorth = Number(latestData?.netWorth) || 0;
  const previousNetWorth = Number(previousData?.netWorth) || 0;
  const change = currentNetWorth - previousNetWorth;
  const changePercentage = previousNetWorth !== 0 ? (change / previousNetWorth) * 100 : 0;

  const isPositive = change >= 0;

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-foreground">
          {config?.title || 'Net Worth Tracker'}
        </h3>
        <TrendingUp className="h-5 w-5 text-brand" />
      </div>

      <div className="mb-4">
        <p className="text-sm text-muted-foreground">Current Net Worth</p>
        <p className="text-2xl font-bold text-foreground">
          {symbol()}
          {currentNetWorth.toFixed(2)}
        </p>
        {previousData && (
          <p className={`text-sm ${isPositive ? 'text-success' : 'text-destructive'}`}>
            {isPositive ? '+' : ''}
            {symbol()}
            {change.toFixed(2)} ({isPositive ? '+' : ''}
            {changePercentage.toFixed(2)}%)
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-2 bg-primary/10 rounded">
          <p className="text-xs text-muted-foreground">Assets</p>
          <p className="text-sm font-semibold text-primary">
            {symbol()}
            {(Number(latestData?.assets) || 0).toFixed(2)}
          </p>
        </div>
        <div className="p-2 bg-destructive/10 rounded">
          <p className="text-xs text-muted-foreground">Liabilities</p>
          <p className="text-sm font-semibold text-destructive">
            {symbol()}
            {(Number(latestData?.liabilities) || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {data.length > 0 && (
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value: number) => format(value)} />
              <Line
                type="monotone"
                dataKey="netWorth"
                name="Net Worth"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {data.length === 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">No net worth data available</p>
        </div>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/analytics')}
        className="mt-3 w-full text-sm text-primary hover:text-primary font-medium"
      >
        View Detailed Report
      </Button>
    </div>
  );
}
