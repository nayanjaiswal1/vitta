import { DollarSign, TrendingUp, TrendingDown, Percent, LucideIcon } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface PortfolioStats {
  totalInvested: number;
  totalCurrentValue: number;
  totalROI: number;
  totalROIPercentage: number;
}

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  bgColor: string;
  iconColor: string;
  valueColor?: string;
}

function StatCard({
  label,
  value,
  icon: Icon,
  bgColor,
  iconColor,
  valueColor = 'text-foreground',
}: StatCardProps) {
  return (
    <div className="rounded-lg bg-card p-6 shadow">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${bgColor}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}

interface PortfolioSummaryProps {
  stats: PortfolioStats;
}

export function PortfolioSummary({ stats }: PortfolioSummaryProps) {
  const { symbol } = useCurrency();
  const totalInvested = stats?.totalInvested ?? 0;
  const totalCurrentValue = stats?.totalCurrentValue ?? 0;
  const totalROI = stats?.totalROI ?? 0;
  const totalROIPercentage = stats?.totalROIPercentage ?? 0;

  const isROIPositive = totalROI >= 0;
  const isROIPercentagePositive = totalROIPercentage >= 0;

  return (
    <div className="grid gap-6 md:grid-cols-4">
      <StatCard
        label="Total Invested"
        value={`${symbol()}${totalInvested.toFixed(2)}`}
        icon={DollarSign}
        bgColor="bg-primary/10"
        iconColor="text-primary"
      />

      <StatCard
        label="Current Value"
        value={`${symbol()}${totalCurrentValue.toFixed(2)}`}
        icon={TrendingUp}
        bgColor="bg-success/10"
        iconColor="text-success"
      />

      <StatCard
        label="Total Return"
        value={`${isROIPositive ? '+' : ''}${symbol()}${totalROI.toFixed(2)}`}
        icon={isROIPositive ? TrendingUp : TrendingDown}
        bgColor={isROIPositive ? 'bg-success/10' : 'bg-destructive/10'}
        iconColor={isROIPositive ? 'text-success' : 'text-destructive'}
        valueColor={isROIPositive ? 'text-success' : 'text-destructive'}
      />

      <StatCard
        label="ROI %"
        value={`${isROIPercentagePositive ? '+' : ''}${totalROIPercentage.toFixed(2)}%`}
        icon={Percent}
        bgColor={isROIPercentagePositive ? 'bg-success/10' : 'bg-destructive/10'}
        iconColor={isROIPercentagePositive ? 'text-success' : 'text-destructive'}
        valueColor={isROIPercentagePositive ? 'text-success' : 'text-destructive'}
      />
    </div>
  );
}
