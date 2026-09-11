import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, Badge } from '@/design-system';

export interface KPIData {
  current: number;
  previous: number;
  change: number;
  changePercentage: number;
  trend: 'UP' | 'DOWN' | 'FLAT';
}

export interface KPICardProps {
  label: string;
  data: KPIData;
  icon: ReactNode;
  formatter?: (value: number) => string;
  variant?: 'success' | 'destructive' | 'info' | 'warning';
  className?: string;
  inverseColors?: boolean;
}

const variantIconColors = {
  success: 'bg-success/10 text-success',
  destructive: 'bg-destructive/10 text-destructive',
  info: 'bg-info/10 text-info',
  warning: 'bg-warning/10 text-warning',
};

export function KPICard({
  label,
  data,
  icon,
  formatter = (value) => value.toFixed(2),
  variant = 'info',
  className = '',
  inverseColors = false,
}: KPICardProps) {
  const getTrendVariant = (trend: 'UP' | 'DOWN' | 'FLAT'): 'success' | 'destructive' | 'muted' => {
    if (trend === 'FLAT') return 'muted';

    const isPositive = trend === 'UP';
    const shouldBeGreen = inverseColors ? !isPositive : isPositive;

    return shouldBeGreen ? 'success' : 'destructive';
  };

  const getTrendIcon = (trend: 'UP' | 'DOWN' | 'FLAT') => {
    if (trend === 'UP') return <TrendingUp className="h-4 w-4" />;
    if (trend === 'DOWN') return <TrendingDown className="h-4 w-4" />;
    return <Minus className="h-4 w-4" />;
  };

  const isZeroState = data.current === 0 && data.previous === 0;

  return (
    <Card variant="default" className={className}>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${variantIconColors[variant]}`}
          >
            {icon}
          </div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
        </div>

        <p className="mt-2 text-2xl font-bold text-foreground">{formatter(data.current)}</p>

        {!isZeroState ? (
          <div className="mt-1.5 flex items-center gap-1.5">
            <Badge
              variant={getTrendVariant(data.trend)}
              className="flex items-center gap-1 text-xs"
            >
              {getTrendIcon(data.trend)}
              <span>
                {data.changePercentage > 0 ? '+' : ''}
                {data.changePercentage.toFixed(1)}%
              </span>
            </Badge>
            <span className="text-xs text-muted-foreground">vs previous</span>
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-muted-foreground italic">No data for period</p>
        )}
      </div>
    </Card>
  );
}

export interface KPICardsGridProps {
  kpis: {
    income: KPIData;
    expenses: KPIData;
    netSavings: KPIData;
    savingsRate: KPIData;
  };
  currencySymbol: string;
}

export function KPICardsGrid({ kpis, currencySymbol }: KPICardsGridProps) {
  const currencyFormatter = (value: number) => `${currencySymbol}${value.toFixed(2)}`;
  const percentageFormatter = (value: number) => `${value.toFixed(1)}%`;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <KPICard
        label="Total Income"
        data={kpis.income}
        icon={<TrendingUp className="h-5 w-5" />}
        variant="success"
        formatter={currencyFormatter}
        inverseColors={false}
      />

      <KPICard
        label="Total Expenses"
        data={kpis.expenses}
        icon={<TrendingDown className="h-5 w-5" />}
        variant="destructive"
        formatter={currencyFormatter}
        inverseColors={true}
      />

      <KPICard
        label="Net Savings"
        data={kpis.netSavings}
        icon={
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        }
        variant="info"
        formatter={currencyFormatter}
        inverseColors={false}
      />

      <KPICard
        label="Savings Rate"
        data={kpis.savingsRate}
        icon={
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
        }
        variant="warning"
        formatter={percentageFormatter}
        inverseColors={false}
      />
    </div>
  );
}
