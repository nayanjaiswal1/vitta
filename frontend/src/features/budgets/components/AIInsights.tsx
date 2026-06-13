import { PieChart, Info, TrendingUp, Lightbulb } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface AIResponse {
  income: number;
  fixedExpenses: {
    savings: number;
    debt: number;
    regular: number;
    total: number;
  };
  summary: {
    totalAllocated: number;
    remaining: number;
    distribution: {
      needs: number;
      wants: number;
      savings: number;
    };
  };
  recommendations: string[];
}

interface AIInsightsProps {
  aiResponse: AIResponse | null;
}

export function AIInsights({ aiResponse }: AIInsightsProps) {
  const { symbol } = useCurrency();

  if (!aiResponse) return null;

  return (
    <div className="space-y-4 mb-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Distribution */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border-2 border-primary/20">
          <div className="flex items-center gap-2 mb-3">
            <PieChart className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-primary">Distribution</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-primary">Needs</span>
              <span className="font-bold text-primary">
                {symbol()}
                {aiResponse.summary.distribution.needs.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-primary">Wants</span>
              <span className="font-bold text-primary">
                {symbol()}
                {aiResponse.summary.distribution.wants.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-primary">Savings</span>
              <span className="font-bold text-primary">
                {symbol()}
                {aiResponse.summary.distribution.savings.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Fixed Expenses */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-5 border-2 border-warning/30">
          <div className="flex items-center gap-2 mb-3">
            <Info className="h-5 w-5 text-warning" />
            <h3 className="font-bold text-warning">Fixed Expenses</h3>
          </div>
          <div className="space-y-2">
            {aiResponse.fixedExpenses.savings > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-warning">Savings</span>
                <span className="font-bold text-warning">
                  {symbol()}
                  {aiResponse.fixedExpenses.savings.toLocaleString()}
                </span>
              </div>
            )}
            {aiResponse.fixedExpenses.debt > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-warning">Debt</span>
                <span className="font-bold text-warning">
                  {symbol()}
                  {aiResponse.fixedExpenses.debt.toLocaleString()}
                </span>
              </div>
            )}
            {aiResponse.fixedExpenses.regular > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-warning">Regular</span>
                <span className="font-bold text-warning">
                  {symbol()}
                  {aiResponse.fixedExpenses.regular.toLocaleString()}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t-2 border-warning/30">
              <span className="text-sm font-bold text-warning">Total</span>
              <span className="font-bold text-warning">
                {symbol()}
                {aiResponse.fixedExpenses.total.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Budget Summary */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border-2 border-success/30">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-5 w-5 text-success" />
            <h3 className="font-bold text-success">Budget Summary</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-success">Income</span>
              <span className="font-bold text-success">
                {symbol()}
                {aiResponse.income.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-success">Allocated</span>
              <span className="font-bold text-success">
                {symbol()}
                {aiResponse.summary.totalAllocated.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t-2 border-success/30">
              <span className="text-sm font-bold text-success">Remaining</span>
              <span className="font-bold text-success">
                {symbol()}
                {aiResponse.summary.remaining.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {aiResponse.recommendations.length > 0 && (
        <div className="bg-accent/10 rounded-xl p-5 border-2 border-accent/30">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-5 w-5 text-accent" />
            <h3 className="font-bold text-foreground">AI Recommendations</h3>
          </div>
          <ul className="space-y-2">
            {aiResponse.recommendations.map((rec, index) => (
              <li key={index} className="flex gap-2 text-sm text-muted-foreground">
                <span className="text-accent font-bold">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
