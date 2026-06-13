import { Activity, CheckCircle, AlertTriangle, XCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface HealthMetrics {
  score: number;
  savingsRate: number;
  debtToIncomeRatio: number;
  emergencyFundMonths: number;
  budgetAdherence: number;
}

interface Props {
  metrics?: HealthMetrics;
  config?: Record<string, any>;
}

export function FinancialHealthWidget({ metrics, config }: Props) {
  const navigate = useNavigate();
  const score = Number(metrics?.score) || 0;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warning';
    return 'text-destructive';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 80) return <CheckCircle className="h-6 w-6 text-success" />;
    if (score >= 60) return <AlertTriangle className="h-6 w-6 text-warning" />;
    return <XCircle className="h-6 w-6 text-destructive" />;
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Attention';
  };

  return (
    <div className="flex flex-col h-full bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {config?.title || 'Financial Health'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">Overall score</p>
        </div>
        <div className="p-1.5 bg-primary/10 rounded-lg">
          <Activity className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4 p-3 bg-muted/30 rounded-xl border border-border/50">
        <div className="relative">
          <div className="absolute inset-0 bg-background rounded-full opacity-50 blur-sm" />
          {getScoreIcon(score)}
        </div>
        <div>
          <div className="flex items-baseline gap-1.5">
            <p className={`text-3xl font-bold tracking-tight ${getScoreColor(score)}`}>{score}</p>
            <span className="text-xs text-muted-foreground font-medium">/100</span>
          </div>
          <p className="text-xs font-medium text-foreground">{getScoreLabel(score)}</p>
        </div>
      </div>

      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors">
          <span className="text-xs text-muted-foreground font-medium">Savings Rate</span>
          <span className="text-xs font-semibold text-foreground font-mono">
            {(Number(metrics?.savingsRate) || 0).toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors">
          <span className="text-xs text-muted-foreground font-medium">Debt to Income</span>
          <span className="text-xs font-semibold text-foreground font-mono">
            {(Number(metrics?.debtToIncomeRatio) || 0).toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors">
          <span className="text-xs text-muted-foreground font-medium">Emergency Fund</span>
          <span className="text-xs font-semibold text-foreground font-mono">
            {(Number(metrics?.emergencyFundMonths) || 0).toFixed(1)} mo
          </span>
        </div>
        <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors">
          <span className="text-xs text-muted-foreground font-medium">Budget Adherence</span>
          <span className="text-xs font-semibold text-foreground font-mono">
            {(Number(metrics?.budgetAdherence) || 0).toFixed(0)}%
          </span>
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/analytics')}
        className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium py-1.5 rounded-md hover:bg-primary/5 transition-colors"
      >
        View Analysis
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
