import { useState } from 'react';
import { Lightbulb, RefreshCw, Filter } from 'lucide-react';
import { useInsights, useFinancialHealth, useGenerateInsights } from '../hooks/useInsights';
import { InsightCard } from '../components/InsightCard';
import { FinancialHealthScore } from '../components/FinancialHealthScore';
import { SavingsOpportunities } from '../components/SavingsOpportunities';
import { TrendCharts } from '../components/TrendCharts';
import { Predictions } from '../components/Predictions';
import { InsightType, InsightSeverity } from '../types/insights.types';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';
import { format, subMonths } from 'date-fns';

export default function InsightsDashboardPage() {
  const [selectedTypes, setSelectedTypes] = useState<InsightType[]>([]);
  const [selectedSeverity, setSelectedSeverity] = useState<InsightSeverity | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const endDate = format(new Date(), 'yyyy-MM-dd');
  const startDate = format(subMonths(new Date(), 1), 'yyyy-MM-dd');

  const {
    data: insights,
    isLoading,
    isFetching,
    error,
  } = useInsights({
    startDate,
    endDate,
    types: selectedTypes.length > 0 ? selectedTypes : undefined,
    useAI: true,
    includePredictions: true,
  });

  const { data: healthData } = useFinancialHealth();
  const generateInsights = useGenerateInsights();

  const handleRefresh = () => {
    generateInsights.mutate({
      startDate,
      endDate,
      useAI: true,
      includePredictions: true,
    });
  };

  const handleTypeFilter = (type: InsightType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const filteredInsights = (insights as any)?.insights.filter((insight: any) => {
    if (selectedSeverity !== 'all' && insight.severity !== selectedSeverity) {
      return false;
    }
    return true;
  });

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      data={insights}
      onRetry={handleRefresh}
      errorTitle="Error Loading Insights"
      errorDescription={error instanceof Error ? error.message : 'Failed to load insights'}
    >
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-end">
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="w-4 h-4" />
              Filters
            </Button>

            <Button onClick={handleRefresh} disabled={generateInsights.isPending} variant="default">
              <RefreshCw
                className={`w-4 h-4 ${generateInsights.isPending ? 'animate-spin' : ''}`}
              />
              {generateInsights.isPending ? 'Generating...' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-card rounded-card shadow-card p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Insight Types
                </label>
                <div className="flex flex-wrap gap-2">
                  {Object.values(InsightType).map((type) => (
                    <Button
                      key={type}
                      onClick={() => handleTypeFilter(type)}
                      variant={selectedTypes.includes(type) ? 'default' : 'ghost'}
                      size="sm"
                      className="rounded-full"
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Severity</label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => setSelectedSeverity('all')}
                    variant={selectedSeverity === 'all' ? 'default' : 'ghost'}
                    size="sm"
                    className="rounded-full"
                  >
                    All
                  </Button>
                  {Object.values(InsightSeverity).map((severity) => (
                    <Button
                      key={severity}
                      onClick={() => setSelectedSeverity(severity)}
                      variant={selectedSeverity === severity ? 'default' : 'ghost'}
                      size="sm"
                      className="rounded-full"
                    >
                      {severity}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Summary Stats */}
        {insights && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-card rounded-card shadow-card p-4">
              <p className="text-sm text-muted-foreground mb-1">Total Insights</p>
              <p className="text-3xl font-bold text-foreground">
                {(insights as any).summary.totalInsights}
              </p>
            </div>

            <div className="bg-card rounded-card shadow-card p-4">
              <p className="text-sm text-muted-foreground mb-1">Success</p>
              <p className="text-3xl font-bold text-success">
                {(insights as any).summary.bySeverity.success || 0}
              </p>
            </div>

            <div className="bg-card rounded-card shadow-card p-4">
              <p className="text-sm text-muted-foreground mb-1">Warnings</p>
              <p className="text-3xl font-bold text-warning">
                {(insights as any).summary.bySeverity.warning || 0}
              </p>
            </div>

            <div className="bg-card rounded-card shadow-card p-4">
              <p className="text-sm text-muted-foreground mb-1">Errors</p>
              <p className="text-3xl font-bold text-error">
                {(insights as any).summary.bySeverity.error || 0}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Financial Health Score - Takes 1 column */}
          {healthData && (
            <div className="lg:col-span-1">
              <FinancialHealthScore health={healthData} />
            </div>
          )}

          {/* Key Insights - Takes 2 columns */}
          <div className="lg:col-span-2">
            <div className="bg-card rounded-card shadow-card p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                Key Insights ({filteredInsights?.length || 0})
              </h2>

              {!filteredInsights || filteredInsights.length === 0 ? (
                <div className="text-center py-12">
                  <Lightbulb className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No insights available. Try adjusting your filters or refresh to generate new
                    insights.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {filteredInsights.map((insight) => (
                    <InsightCard key={insight.id} insight={insight} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Savings Opportunities */}
        {insights?.savingsOpportunities && (insights as any).savingsOpportunities.length > 0 && (
          <SavingsOpportunities opportunities={(insights as any).savingsOpportunities} />
        )}

        {/* Trends */}
        {insights?.categoryTrends && (insights as any).categoryTrends.length > 0 && (
          <TrendCharts trends={(insights as any).categoryTrends} />
        )}

        {/* Predictions */}
        {insights?.predictions && <Predictions predictions={(insights as any).predictions} />}

        {/* Period Info */}
        {insights && (
          <div className="bg-muted rounded-card p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Insights generated for period:{' '}
              <span className="font-medium text-foreground">
                {format(new Date((insights as any).period.startDate), 'MMM dd, yyyy')} -{' '}
                {format(new Date((insights as any).period.endDate), 'MMM dd, yyyy')}
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Last updated:{' '}
              {format(new Date((insights as any).generatedAt), 'MMM dd, yyyy hh:mm a')}
            </p>
          </div>
        )}
      </div>
    </QueryBoundary>
  );
}
