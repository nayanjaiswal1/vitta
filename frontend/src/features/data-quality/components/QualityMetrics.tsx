import { PieChart, BarChart3, TrendingUp, Table } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/Card';
import { Progress } from '@/design-system/Progress';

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

interface QualityMetricsProps {
  metrics: CategorizationMetrics;
  isLoading?: boolean;
}

export function QualityMetrics({ metrics, isLoading }: QualityMetricsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="h-20 animate-pulse bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const autoPercentage =
    metrics.totalCategorized > 0
      ? Math.round((metrics.autoCategorized / metrics.totalCategorized) * 100)
      : 0;
  const manualPercentage =
    metrics.totalCategorized > 0
      ? Math.round((metrics.manualCategorized / metrics.totalCategorized) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Categorized</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCategorized}</div>
            <p className="text-xs text-muted-foreground">transactions analyzed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Auto Categorized</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.autoCategorized}</div>
            <p className="text-xs text-muted-foreground">{autoPercentage}% of total</p>
            <Progress value={autoPercentage} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Manual Corrections</CardTitle>
            <Table className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.manualCategorized}</div>
            <p className="text-xs text-muted-foreground">{manualPercentage}% of total</p>
            <Progress value={manualPercentage} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accuracy Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.accuracyRate}%</div>
            <p className="text-xs text-muted-foreground">based on feedback</p>
            <Progress
              value={metrics.accuracyRate}
              className={`mt-2 h-2 ${
                metrics.accuracyRate >= 85
                  ? '[&>*]:bg-success/10'
                  : metrics.accuracyRate >= 60
                    ? '[&>*]:bg-warning/10'
                    : '[&>*]:bg-destructive/10'
              }`}
            />
          </CardContent>
        </Card>
      </div>

      {/* Confidence Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Confidence Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>High Confidence (&gt;85%)</span>
                <span className="font-medium">{metrics.highConfidenceCount}</span>
              </div>
              <Progress
                value={
                  metrics.totalCategorized > 0
                    ? (metrics.highConfidenceCount / metrics.totalCategorized) * 100
                    : 0
                }
                className="h-3 [&>*]:bg-success/10"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>Medium Confidence (60-85%)</span>
                <span className="font-medium">{metrics.mediumConfidenceCount}</span>
              </div>
              <Progress
                value={
                  metrics.totalCategorized > 0
                    ? (metrics.mediumConfidenceCount / metrics.totalCategorized) * 100
                    : 0
                }
                className="h-3 [&>*]:bg-warning/10"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>Low Confidence (&lt;60%)</span>
                <span className="font-medium">{metrics.lowConfidenceCount}</span>
              </div>
              <Progress
                value={
                  metrics.totalCategorized > 0
                    ? (metrics.lowConfidenceCount / metrics.totalCategorized) * 100
                    : 0
                }
                className="h-3 [&>*]:bg-destructive/10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Categories Table */}
      <Card>
        <CardHeader>
          <CardTitle>Top Categories</CardTitle>
        </CardHeader>
        <CardContent>
          {metrics.topCategories.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Category</th>
                    <th className="text-right py-3 px-4 font-medium">Transactions</th>
                    <th className="text-right py-3 px-4 font-medium">Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.topCategories.map((cat) => (
                    <tr key={cat.categoryId} className="border-b">
                      <td className="py-3 px-4">{cat.category}</td>
                      <td className="text-right py-3 px-4">{cat.count}</td>
                      <td className="text-right py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            cat.accuracy >= 85
                              ? 'bg-success/10 text-success'
                              : cat.accuracy >= 60
                                ? 'bg-warning/10 text-warning'
                                : 'bg-destructive/10 text-destructive'
                          }`}
                        >
                          {cat.accuracy}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-6">
              No categorized transactions yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
