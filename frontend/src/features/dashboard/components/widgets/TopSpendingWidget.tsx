import { TrendingDown, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import type { CategoryStat } from '@/types/api.types';
import { Button } from '@/components/ui/button';

interface CategorySpending extends CategoryStat {
  category: string;
  color?: string;
}

interface Props {
  data?: CategoryStat[];
  config?: Record<string, any>;
}

export function TopSpendingWidget({ data = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();

  const mappedData: CategorySpending[] = data.map((stat) => ({
    ...stat,
    category: stat.categoryName,
  }));

  const topCategories = mappedData.slice(0, 5);

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Top Spending'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Where your money goes</p>
        </div>
        <div className="p-1.5 bg-destructive/10 rounded-lg">
          <TrendingDown className="h-4 w-4 text-destructive" />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-1 custom-scrollbar">
        {topCategories.map((item, index) => (
          <div key={index} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{item.category}</span>
              <span className="font-mono font-semibold text-foreground">
                {symbol()}
                {(Number(item.amount) || 0).toFixed(2)}
              </span>
            </div>
            <div className="relative h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="absolute top-0 left-0 h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${Number(item.percentage) || 0}%`,
                  backgroundColor: item.color || 'hsl(var(--primary))',
                }}
              />
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground font-medium">
                {(Number(item.percentage) || 0).toFixed(0)}% of total
              </span>
            </div>
          </div>
        ))}
      </div>

      {topCategories.length === 0 && (
        <div className="flex-1 flex items-center justify-center text-center p-4">
          <p className="text-xs text-muted-foreground">
            No spending data available for this period
          </p>
        </div>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/analytics')}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        View Full Report
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
