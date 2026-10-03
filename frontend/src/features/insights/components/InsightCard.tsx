import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { Insight, InsightSeverity } from '../types/insights.types';
import { cn } from '@/lib/utils';

const SEVERITY = {
  [InsightSeverity.SUCCESS]: { icon: CheckCircle2, className: 'text-success' },
  [InsightSeverity.WARNING]: { icon: AlertTriangle, className: 'text-warning' },
  [InsightSeverity.ERROR]: { icon: XCircle, className: 'text-destructive' },
  [InsightSeverity.INFO]: { icon: Info, className: 'text-info' },
} as const;

/** One insight as a compact row: what happened and, if any, what to do about it. */
export function InsightCard({ insight }: { insight: Insight }) {
  const { icon: Icon, className } =
    SEVERITY[insight.severity as InsightSeverity] ?? SEVERITY[InsightSeverity.INFO];
  return (
    <li className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', className)} />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{insight.title}</p>
        <p className="text-sm text-muted-foreground">{insight.description}</p>
        {insight.actionable && (
          <p className="mt-1 text-xs text-foreground/80">→ {insight.actionable}</p>
        )}
      </div>
    </li>
  );
}
