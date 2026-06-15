import { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Info,
  DollarSign,
  Target,
  PiggyBank,
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Insight, InsightSeverity } from '../types/insights.types';
import { useCurrency } from '@/hooks/useCurrency';
import { Card } from '@/design-system/components/Card/Card';
import { Badge } from '@/design-system/components/Badge/Badge';
import { cn } from '@/design-system/utils/cn';

interface InsightCardProps {
  insight: Insight;
  onActionClick?: (insight: Insight) => void;
}

export const InsightCard: React.FC<InsightCardProps> = ({ insight, onActionClick }) => {
  const [expanded, setExpanded] = useState(false);
  const { symbol } = useCurrency();

  const getSeverityVariant = (severity: InsightSeverity | 'info' | 'warning' | 'success' | 'error') => {
    switch (severity) {
      case InsightSeverity.SUCCESS:
        return 'success';
      case InsightSeverity.WARNING:
        return 'warning';
      case InsightSeverity.ERROR:
        return 'destructive';
      default:
        return 'info';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'spending':
        return DollarSign;
      case 'budget':
        return Target;
      case 'savings':
        return PiggyBank;
      case 'anomaly':
        return AlertTriangle;
      case 'trend':
        return BarChart3;
      case 'health':
        return Activity;
      default:
        return Info;
    }
  };

  const getSeverityIcon = (severity: InsightSeverity | 'info' | 'warning' | 'success' | 'error') => {
    switch (severity) {
      case InsightSeverity.SUCCESS:
        return CheckCircle;
      case InsightSeverity.WARNING:
        return AlertTriangle;
      case InsightSeverity.ERROR:
        return AlertTriangle;
      default:
        return Info;
    }
  };

  const severityVariant = getSeverityVariant(insight.severity);
  const TypeIcon = getTypeIcon(insight.type);
  const SeverityIcon = getSeverityIcon(insight.severity);

  return (
    <Card
      variant="elevated"
      className={cn(
        'p-4 transition-all duration-200',
        severityVariant === 'success' && 'border-success/30 bg-success/5',
        severityVariant === 'warning' && 'border-warning/30 bg-warning/5',
        severityVariant === 'destructive' && 'border-destructive/30 bg-destructive/5',
        severityVariant === 'info' && 'border-info/30 bg-info/5',
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <Badge variant={severityVariant} className="p-2 rounded-lg">
            <TypeIcon className="w-5 h-5" />
          </Badge>

          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-foreground">{insight.title}</h3>
              <SeverityIcon
                className={cn(
                  'w-4 h-4',
                  severityVariant === 'success' && 'text-success',
                  severityVariant === 'warning' && 'text-warning',
                  severityVariant === 'destructive' && 'text-destructive',
                  severityVariant === 'info' && 'text-info',
                )}
              />
            </div>

            <p className="text-sm text-muted-foreground mb-2">{insight.description}</p>

            {insight.category && (
              <Badge variant={severityVariant} className="mr-2">
                {insight.category}
              </Badge>
            )}

            {insight.amount !== undefined && (
              <Badge variant={severityVariant}>
                {symbol()}
                {Math.abs(insight.amount).toFixed(2)}
                {insight.percentage !== undefined && (
                  <span className="ml-1">({Math.abs(insight.percentage).toFixed(1)}%)</span>
                )}
              </Badge>
            )}

            {expanded && (
              <div className="mt-3 pt-3 border-t border-border">
                {insight.actionable && (
                  <div className="mb-2">
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Recommended Action:
                    </p>
                    <p className="text-sm text-foreground">{insight.actionable}</p>
                  </div>
                )}

                {insight.impact && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Potential Impact:
                    </p>
                    <p className="text-sm font-medium text-foreground">{insight.impact}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setExpanded(!expanded)}
          className="ml-2 h-7 w-7"
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </Button>
      </div>

      {(insight.actionable || onActionClick) && expanded && (
        <div className="mt-3 pt-3 border-t border-border">
          <Badge
            variant={severityVariant}
            className="cursor-pointer hover:opacity-80 px-3 py-2"
            onClick={() => onActionClick?.(insight)}
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              Take Action
              <ArrowRight className="w-4 h-4" />
            </span>
          </Badge>
        </div>
      )}
    </Card>
  );
};
