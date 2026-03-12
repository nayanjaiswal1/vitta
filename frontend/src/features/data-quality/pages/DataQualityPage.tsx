import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { QualityMetrics } from '../components/QualityMetrics';

interface CategorizationMetrics {
  totalCategorized: number;
  autoCategorized: number;
  manualCategorized: number;
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  lowConfidenceCount: number;
  accuracyRate: number;
  topCategories: Array<{
    category: string;
    categoryId: string;
    count: number;
    accuracy: number;
  }>;
}

export default function DataQualityPage() {
  const {
    data: metrics,
    isLoading,
    error,
  } = useQuery<CategorizationMetrics>({
    queryKey: ['data-quality-metrics'],
    queryFn: async () => {
      const response = await api.get<CategorizationMetrics>('/data-quality/metrics');
      return response.data;
    },
  });

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive rounded-card p-6">
          <h3 className="text-lg font-semibold text-destructive mb-2">
            Error Loading Data Quality Metrics
          </h3>
          <p className="text-destructive/80">
            {error instanceof Error ? error.message : 'Failed to load metrics'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Quality</h1>
          <p className="text-muted-foreground mt-1">
            Monitor AI categorization accuracy and identify areas for improvement
          </p>
        </div>
      </div>

      {metrics ? (
        <QualityMetrics metrics={metrics} isLoading={isLoading} />
      ) : (
        <QualityMetrics
          metrics={{
            totalCategorized: 0,
            autoCategorized: 0,
            manualCategorized: 0,
            highConfidenceCount: 0,
            mediumConfidenceCount: 0,
            lowConfidenceCount: 0,
            accuracyRate: 0,
            topCategories: [],
          }}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
