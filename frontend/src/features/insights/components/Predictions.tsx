import { TrendingUp, AlertTriangle, Target, DollarSign } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useCurrency } from '@/hooks/useCurrency';

interface PredictionsProps {
  predictions: {
    nextMonthExpenses: number;
    expectedSavings: number;
    budgetRisks: string[];
    confidence: number;
    byCategory: Array<{
      category: string;
      predictedAmount: number;
      confidence: number;
      historicalAverage: number;
      basis: string;
    }>;
  };
}

export const Predictions: React.FC<PredictionsProps> = ({ predictions }) => {
  const { symbol } = useCurrency();

  const chartData = predictions.byCategory.slice(0, 8).map((pred) => ({
    category: pred.category.length > 15 ? pred.category.substring(0, 12) + '...' : pred.category,
    predicted: pred.predictedAmount,
    historical: pred.historicalAverage,
  }));

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-success';
    if (confidence >= 60) return 'text-warning';
    return 'text-error';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 80) return 'bg-success/10';
    if (confidence >= 60) return 'bg-warning/10';
    return 'bg-error/10';
  };

  return (
    <div className="bg-card rounded-card shadow-card p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-card">
            <TrendingUp className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Next Month Predictions
            </h2>
            <p className="text-sm text-muted-foreground">
              Based on 3-month historical analysis
            </p>
          </div>
        </div>

        <div
          className={`px-3 py-1 rounded-full text-sm font-medium ${getConfidenceBg(predictions.confidence)} ${getConfidenceColor(predictions.confidence)}`}
        >
          {predictions.confidence}% Confidence
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-info/10 border border-info/20 rounded-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Projected Expenses</p>
              <p className="text-3xl font-bold text-foreground">
                {symbol()}
                {predictions.nextMonthExpenses.toFixed(2)}
              </p>
            </div>
            <div className="p-3 bg-info/20 rounded-full">
              <DollarSign className="w-6 h-6 text-info" />
            </div>
          </div>
        </div>

        <div className="bg-success/10 border border-success/20 rounded-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Expected Savings</p>
              <p className="text-3xl font-bold text-foreground">
                {symbol()}
                {predictions.expectedSavings.toFixed(2)}
              </p>
            </div>
            <div className="p-3 bg-success/20 rounded-full">
              <Target className="w-6 h-6 text-success" />
            </div>
          </div>
        </div>
      </div>

      {/* Budget Risks */}
      {predictions.budgetRisks.length > 0 && (
        <div className="mb-6 bg-warning/10 border border-warning/20 rounded-card p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                Budget Risks Detected
              </h3>
              <ul className="space-y-1">
                {predictions.budgetRisks.map((risk, index) => (
                  <li key={index} className="text-sm text-foreground/80">
                    • {risk}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Prediction Chart */}
      <div className="mb-6">
        <h3 className="font-semibold text-foreground mb-3">
          Category-wise Predictions
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
            <XAxis dataKey="category" style={{ fontSize: '12px' }} />
            <YAxis style={{ fontSize: '12px' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--foreground))',
              }}
              formatter={(value: number) => `${symbol()}${value.toFixed(2)}`}
            />
            <Legend />
            <Bar dataKey="predicted" fill="hsl(var(--primary))" name="Predicted" radius={[8, 8, 0, 0]} />
            <Bar dataKey="historical" fill="hsl(var(--secondary))" name="Historical Avg" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Predictions */}
      <div className="space-y-3">
        <h3 className="font-semibold text-foreground mb-3">Detailed Breakdown</h3>

        <div className="grid grid-cols-1 gap-3">
          {predictions.byCategory.slice(0, 6).map((pred, index) => {
            const difference = pred.predictedAmount - pred.historicalAverage;
            const percentChange =
              pred.historicalAverage > 0 ? (difference / pred.historicalAverage) * 100 : 0;

            return (
              <div
                key={index}
                className="border border-border rounded-card p-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground mb-1">
                      {pred.category}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded ${getConfidenceBg(pred.confidence)} ${getConfidenceColor(pred.confidence)}`}
                      >
                        {pred.confidence}% confidence
                      </span>
                      {percentChange !== 0 && (
                        <span
                          className={`text-xs ${percentChange > 0 ? 'text-error' : 'text-success'}`}
                        >
                          {percentChange > 0 ? '↑' : '↓'} {Math.abs(percentChange).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">
                      {symbol()}
                      {pred.predictedAmount.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">predicted</p>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Historical avg: {symbol()}
                  {pred.historicalAverage.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 p-3 bg-info/10 border border-info/20 rounded-card">
        <p className="text-xs text-foreground">
          <strong>Note:</strong> Predictions are based on your spending patterns from the last 3
          months. Actual expenses may vary based on seasonal changes, one-time purchases, and
          lifestyle adjustments.
        </p>
      </div>
    </div>
  );
};
