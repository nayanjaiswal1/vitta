import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { format, subMonths } from 'date-fns';
import { useInsights, useFinancialHealth, useGenerateInsights } from '../hooks/useInsights';
import { InsightCard } from '../components/InsightCard';
import { FinancialHealthScore } from '../components/FinancialHealthScore';
import { SavingsOpportunities } from '../components/SavingsOpportunities';
import { TrendCharts } from '../components/TrendCharts';
import { Predictions } from '../components/Predictions';
import type { InsightsResponse } from '../types/insights.types';
import { Button } from '@/design-system';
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
  const [expanded, setExpanded] = useState(false);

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
            <section className="flex flex-col rounded-xl border border-border bg-card p-4 lg:row-span-2">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">What we noticed</h2>
                {insights.insights.length > 0 && (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => setExpanded((e) => !e)}
                  >
                    {expanded ? 'Collapse' : 'Expand'}
                  </Button>
                )}
              </div>
              {insights.insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing stands out this month.</p>
              ) : (
                // Collapsed: the list fills whatever height the grid neighbours give the card and scrolls.
                <div className={expanded ? '' : 'relative min-h-[20rem] flex-1'}>
                  <ul
                    className={`divide-y divide-border ${expanded ? '' : 'custom-scrollbar absolute inset-0 overflow-y-auto pr-1'}`}
                  >
                    {insights.insights.map((i) => (
                      <InsightCard key={i.id} insight={i} />
                    ))}
                  </ul>
                </div>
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
