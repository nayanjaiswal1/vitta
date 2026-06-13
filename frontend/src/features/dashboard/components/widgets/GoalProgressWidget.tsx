import { Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import type { Goal as ApiGoal } from '@/types/api.types';
import { Button } from '@/components/ui/button';

interface Goal extends ApiGoal {
  category?: string;
}

interface Props {
  goals?: Goal[];
  config?: Record<string, any>;
}

export function GoalProgressWidget({ goals = [], config }: Props) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();

  const activeGoals = goals.slice(0, 3);

  const getProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  return (
    <div className="rounded-card border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-foreground">
          {config?.title || 'Goal Progress'}
        </h3>
        <Target className="h-5 w-5 text-primary" />
      </div>

      <div className="space-y-4">
        {activeGoals.map((goal) => {
          const current = Number(goal.currentAmount) || 0;
          const target = Number(goal.targetAmount) || 0;
          const progress = target > 0 ? Math.min((current / target) * 100, 100) : 0;

          return (
            <div key={goal.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{goal.name}</p>
                  <p className="text-xs text-muted-foreground">{goal.category}</p>
                </div>
                <p className="text-sm font-semibold text-foreground ml-2">{progress.toFixed(0)}%</p>
              </div>
              <div className="relative">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      progress >= 100
                        ? 'bg-success'
                        : progress >= 75
                          ? 'bg-info'
                          : progress >= 50
                            ? 'bg-warning'
                            : 'bg-error'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {symbol()}
                  {current.toFixed(2)}
                </span>
                <span>
                  of {symbol()}
                  {target.toFixed(2)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {activeGoals.length === 0 && (
        <div className="text-center py-6">
          <Target className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No active goals</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/goals')}
            className="text-sm text-primary hover:text-primary font-medium"
          >
            Create Your First Goal
          </Button>
        </div>
      )}

      {activeGoals.length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/goals')}
          className="mt-4 w-full text-sm text-primary hover:text-primary font-medium"
        >
          View All Goals
        </Button>
      )}
    </div>
  );
}
