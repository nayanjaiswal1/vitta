import { PiggyBank, Clock, Zap, TrendingUp } from 'lucide-react';
import { SavingsOpportunity } from '../types/insights.types';
import { useCurrency } from '@/hooks/useCurrency';

interface SavingsOpportunitiesProps {
  opportunities: SavingsOpportunity[];
}

export const SavingsOpportunities: React.FC<SavingsOpportunitiesProps> = ({ opportunities }) => {
  const { symbol } = useCurrency();

  const getDifficultyBadge = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return {
          bg: 'bg-success/10',
          text: 'text-success',
          label: 'Easy',
        };
      case 'medium':
        return {
          bg: 'bg-warning/10',
          text: 'text-warning',
          label: 'Medium',
        };
      case 'hard':
        return {
          bg: 'bg-error/10',
          text: 'text-error',
          label: 'Hard',
        };
      default:
        return {
          bg: 'bg-muted',
          text: 'text-muted-foreground',
          label: difficulty,
        };
    }
  };

  const getTimeframeBadge = (timeframe: string) => {
    switch (timeframe) {
      case 'immediate':
        return {
          icon: Zap,
          bg: 'bg-info/10',
          text: 'text-info',
          label: 'Immediate',
        };
      case 'short_term':
        return {
          icon: Clock,
          bg: 'bg-primary/10',
          text: 'text-primary',
          label: 'Short Term',
        };
      case 'long_term':
        return {
          icon: TrendingUp,
          bg: 'bg-secondary/10',
          text: 'text-secondary',
          label: 'Long Term',
        };
      default:
        return {
          icon: Clock,
          bg: 'bg-muted',
          text: 'text-muted-foreground',
          label: timeframe,
        };
    }
  };

  const totalPotentialSavings = opportunities.reduce((sum, opp) => sum + opp.potentialSavings, 0);

  if (opportunities.length === 0) {
    return (
      <div className="bg-card rounded-card shadow-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-success/10 rounded-card">
            <PiggyBank className="w-6 h-6 text-success" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Savings Opportunities</h2>
        </div>
        <p className="text-muted-foreground">
          Great job! No significant savings opportunities identified. Keep up the good work!
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-card shadow-card p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-success/10 rounded-card">
            <PiggyBank className="w-6 h-6 text-success" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Savings Opportunities
            </h2>
            <p className="text-sm text-muted-foreground">
              {opportunities.length} opportunities found
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-sm text-muted-foreground">Potential Monthly Savings</p>
          <p className="text-2xl font-bold text-success">
            {symbol()}
            {totalPotentialSavings.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {opportunities.map((opportunity) => {
          const difficulty = getDifficultyBadge(opportunity.difficulty);
          const timeframe = getTimeframeBadge(opportunity.timeframe);
          const TimeframeIcon = timeframe.icon;

          return (
            <div
              key={opportunity.id}
              className="border border-border rounded-card p-4 hover:shadow-card transition-shadow"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-foreground">
                      {opportunity.category}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${difficulty.bg} ${difficulty.text}`}
                    >
                      {difficulty.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${timeframe.bg} ${timeframe.text}`}
                    >
                      <TimeframeIcon className="w-3 h-3" />
                      {timeframe.label}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">
                    {opportunity.description}
                  </p>

                  <div className="bg-info/10 border border-info/20 rounded-card p-3 mb-2">
                    <p className="text-sm font-medium text-foreground">
                      💡 {opportunity.actionable}
                    </p>
                  </div>
                </div>

                <div className="ml-4 text-right">
                  <p className="text-sm text-muted-foreground">Save</p>
                  <p className="text-xl font-bold text-success">
                    {symbol()}
                    {opportunity.potentialSavings.toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground">/month</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-4 border-t border-border">
        <div className="bg-success/10 border border-success/20 rounded-card p-4">
          <div className="flex items-center gap-3">
            <PiggyBank className="w-8 h-8 text-success" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Annual Savings Potential
              </p>
              <p className="text-2xl font-bold text-success">
                {symbol()}
                {(totalPotentialSavings * 12).toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                If you implement all recommendations
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
