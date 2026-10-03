import { RefreshCw } from 'lucide-react';
import { format, subMonths } from 'date-fns';
import { useInsights, useFinancialHealth, useGenerateInsights } from '../hooks/useInsights';
import { InsightCard } from '../components/InsightCard';
import { FinancialHealthScore } from '../components/FinancialHealthScore';
import { SavingsOpportunities } from '../components/SavingsOpportunities';
import { TrendCharts } from '../components/TrendCharts';
import { Predictions } from '../components/Predictions';
import type { InsightsResponse } from '../types/insights.types';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';

export default function InsightsDashboardPage() {
  const options = {
    startDate: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    useAI: true,
    includePredictions: true,
  };
  const { data, isLoading, isFetching, error } = useInsights(options);
  const { data: health } = useFinancialHealth();
  const generate = useGenerateInsights();
  const insights = data as InsightsResponse | undefined;
  const refresh = () => generate.mutate(options);

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      data={insights}
      onRetry={refresh}
      errorTitle="Couldn't load insights"
    >
      {insights && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Last 30 days · updated {format(new Date(insights.generatedAt), 'd MMM, h:mm a')}
            </span>
            <Button variant="ghost" size="sm" onClick={refresh} disabled={generate.isPending}>
              <RefreshCw className={`h-4 w-4 ${generate.isPending ? 'animate-spin' : ''}`} />
              {generate.isPending ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {health && <FinancialHealthScore health={health} />}
            {insights.predictions && <Predictions predictions={insights.predictions} />}
            <section className="rounded-xl border border-border bg-card p-4 lg:row-span-2">
              <h2 className="mb-3 text-sm font-semibold text-foreground">What we noticed</h2>
              {insights.insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing stands out this month.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {insights.insights.map((i) => (
                    <InsightCard key={i.id} insight={i} />
                  ))}
                </ul>
              )}
            </section>
            {!!insights.categoryTrends?.length && (
              <div className="lg:col-span-2">
                <TrendCharts trends={insights.categoryTrends} />
              </div>
            )}
          </div>

          {!!insights.savingsOpportunities?.length && (
            <SavingsOpportunities opportunities={insights.savingsOpportunities} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}
