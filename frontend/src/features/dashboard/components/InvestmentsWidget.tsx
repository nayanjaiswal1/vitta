import { ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface PortfolioStats {
  totalCurrentValue: number;
  totalROI: number;
  totalROIPercentage: number;
}

interface InvestmentsWidgetProps {
  portfolioStats: PortfolioStats;
  onClick: () => void;
}

export function InvestmentsWidget({ portfolioStats, onClick }: InvestmentsWidgetProps) {
  const { symbol } = useCurrency();
  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-lg bg-card p-6 shadow transition-shadow hover:shadow-card-hover"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Investments</h2>
        <ArrowRight className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Portfolio Value</span>
          <span className="font-semibold text-foreground">
            {symbol()}
            {portfolioStats.totalCurrentValue.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total Return</span>
          <span
            className={`font-semibold ${
              portfolioStats.totalROI >= 0 ? 'text-success' : 'text-destructive'
            }`}
          >
            {portfolioStats.totalROI >= 0 ? '+' : ''}
            {symbol()}
            {portfolioStats.totalROI.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">ROI</span>
          <span
            className={`font-semibold ${
              portfolioStats.totalROIPercentage >= 0 ? 'text-success' : 'text-destructive'
            }`}
          >
            {portfolioStats.totalROIPercentage >= 0 ? '+' : ''}
            {portfolioStats.totalROIPercentage.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
}
