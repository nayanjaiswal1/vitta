import { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { FinancialHealth } from '../types/insights.types';
import { Button } from '@/components/ui/button';

interface FinancialHealthScoreProps {
  health: FinancialHealth;
}

export const FinancialHealthScore: React.FC<FinancialHealthScoreProps> = ({ health }) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'text-success';
      case 'good':
        return 'text-info';
      case 'fair':
        return 'text-warning';
      case 'needs_improvement':
        return 'text-error';
      default:
        return 'text-muted-foreground';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'hsl(var(--success))';
    if (score >= 60) return 'hsl(var(--info))';
    if (score >= 40) return 'hsl(var(--warning))';
    return 'hsl(var(--error))';
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return 'from-success to-green-400';
    if (score >= 60) return 'from-info to-cyan-400';
    if (score >= 40) return 'from-warning to-orange-400';
    return 'from-error to-rose-400';
  };

  const getTrendIcon = () => {
    switch (health.trend.direction) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-success" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-error" />;
      default:
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTrendText = () => {
    if (health.trend.change === 0) return 'No change from last month';
    const direction = health.trend.change > 0 ? 'up' : 'down';
    return `${Math.abs(health.trend.change)} points ${direction} from last month`;
  };

  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference - (health.score / 100) * circumference;

  return (
    <div className="bg-card rounded-card shadow-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-foreground">Financial Health Score</h2>
        <Button
          variant="link"
          size="sm"
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="h-auto p-0 flex items-center gap-1"
        >
          {showBreakdown ? (
            <>
              Hide Details <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              Show Details <ChevronDown className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>

      <div className="flex items-center justify-center mb-6">
        <div className="relative">
          <svg width="200" height="200" className="transform -rotate-90">
            {/* Background circle */}
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              className="text-border"
            />
            {/* Progress circle */}
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke={getScoreColor(health.score)}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Score display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-4xl font-bold text-foreground">{health.score}</div>
            <div className="text-sm text-muted-foreground">out of 100</div>
          </div>
        </div>
      </div>

      <div className="text-center mb-4">
        <div className={`text-lg font-semibold capitalize ${getStatusColor(health.status)}`}>
          {health.status.replace('_', ' ')}
        </div>
        <div className="flex items-center justify-center gap-2 mt-2 text-sm text-muted-foreground">
          {getTrendIcon()}
          <span>{getTrendText()}</span>
        </div>
      </div>

      {showBreakdown && (
        <div className="space-y-4 pt-4 border-t border-border">
          <h3 className="font-semibold text-foreground mb-3">Score Breakdown</h3>

          {/* Savings Rate */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">Savings Rate</span>
              <span className="font-medium text-foreground">
                {health.breakdown.savingsRate.score}/25
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full bg-gradient-to-r ${getProgressColor(health.breakdown.savingsRate.score * 4)}`}
                style={{ width: `${(health.breakdown.savingsRate.score / 25) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Current: {health.breakdown.savingsRate.value.toFixed(1)}%
            </p>
          </div>

          {/* Budget Adherence */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">Budget Adherence</span>
              <span className="font-medium text-foreground">
                {health.breakdown.budgetAdherence.score}/25
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full bg-gradient-to-r ${getProgressColor(health.breakdown.budgetAdherence.score * 4)}`}
                style={{ width: `${(health.breakdown.budgetAdherence.score / 25) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              On track: {health.breakdown.budgetAdherence.value.toFixed(1)}%
            </p>
          </div>

          {/* Expense Ratio */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">Expense Management</span>
              <span className="font-medium text-foreground">
                {health.breakdown.expenseRatio.score}/25
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full bg-gradient-to-r ${getProgressColor(health.breakdown.expenseRatio.score * 4)}`}
                style={{ width: `${(health.breakdown.expenseRatio.score / 25) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Expense ratio: {health.breakdown.expenseRatio.value.toFixed(1)}%
            </p>
          </div>

          {/* Financial Stability */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">Financial Stability</span>
              <span className="font-medium text-foreground">
                {health.breakdown.stability.score}/25
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full bg-gradient-to-r ${getProgressColor(health.breakdown.stability.score * 4)}`}
                style={{ width: `${(health.breakdown.stability.score / 25) * 100}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Stability: {health.breakdown.stability.value.toFixed(1)}%
            </p>
          </div>

          {/* Recommendations */}
          {health.recommendations.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Recommendations
              </h4>
              <ul className="space-y-2">
                {health.recommendations.map((rec, index) => (
                  <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
