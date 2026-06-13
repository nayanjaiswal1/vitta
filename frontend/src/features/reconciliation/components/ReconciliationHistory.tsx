import React from 'react';
import { CheckCircle, XCircle, Clock, Calendar, DollarSign, Eye } from 'lucide-react';
import { useReconciliationHistory } from '../hooks/useReconciliation';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface ReconciliationHistoryProps {
  accountId: string;
  onViewDetails?: (reconciliationId: string) => void;
}

export const ReconciliationHistory: React.FC<ReconciliationHistoryProps> = ({
  accountId,
  onViewDetails,
}) => {
  const { symbol } = useCurrency();
  const { history, isLoading } = useReconciliationHistory(accountId);

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
      completed: {
        label: 'Completed',
        color: 'bg-success/10 text-success',
        icon: CheckCircle,
      },
      in_progress: {
        label: 'In Progress',
        color: 'bg-primary/10 text-primary',
        icon: Clock,
      },
      cancelled: {
        label: 'Cancelled',
        color: 'bg-muted/10 text-muted-foreground',
        icon: XCircle,
      },
    };

    const config = statusConfig[status] || statusConfig.cancelled;
    const Icon = config.icon;

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${config.color}`}
      >
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-card rounded-lg shadow p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-muted/10 rounded w-1/4"></div>
          <div className="space-y-3">
            <div className="h-16 bg-muted/10 rounded"></div>
            <div className="h-16 bg-muted/10 rounded"></div>
            <div className="h-16 bg-muted/10 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="bg-card rounded-lg shadow p-8 text-center">
        <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-lg font-medium text-foreground mb-2">No Reconciliation History</h3>
        <p className="text-muted-foreground">
          You haven't reconciled this account yet. Start your first reconciliation to see the
          history here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-lg shadow border border-border">
      <div className="p-4 border-b border-border">
        <h3 className="text-lg font-semibold text-foreground">Reconciliation History</h3>
      </div>
      <div className="divide-y divide-gray-200">
        {history.map((reconciliation: any) => (
          <div key={reconciliation.id} className="p-4 hover:bg-muted transition-colors">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  {getStatusBadge(reconciliation.status)}
                  {reconciliation.difference !== undefined &&
                    reconciliation.difference !== null &&
                    Math.abs(reconciliation.difference) < 0.01 && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-success/10 text-success">
                        <CheckCircle className="w-3 h-3" />
                        Balanced
                      </span>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <div>
                      <div className="text-xs text-muted-foreground">Period</div>
                      <div className="font-medium text-foreground">
                        {new Date(reconciliation.startDate).toLocaleDateString()} -{' '}
                        {new Date(reconciliation.endDate).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                    <div>
                      <div className="text-xs text-muted-foreground">Statement Balance</div>
                      <div className="font-medium text-foreground">
                        {symbol()}
                        {reconciliation.statementBalance.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle className="w-4 h-4" />
                    <div>
                      <div className="text-xs text-muted-foreground">Matched</div>
                      <div className="font-medium text-foreground">
                        {reconciliation.matchedCount} / {reconciliation.statementTransactionCount}
                      </div>
                    </div>
                  </div>

                  {reconciliation.difference !== undefined &&
                    reconciliation.difference !== null && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                        <div>
                          <div className="text-xs text-muted-foreground">Difference</div>
                          <div
                            className={`font-medium ${
                              Math.abs(reconciliation.difference) < 0.01
                                ? 'text-success'
                                : 'text-destructive'
                            }`}
                          >
                            {symbol()}
                            {Math.abs(reconciliation.difference).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    )}
                </div>

                {reconciliation.completedAt && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    Completed on {new Date(reconciliation.completedAt).toLocaleString()}
                  </div>
                )}
              </div>

              {onViewDetails && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onViewDetails(reconciliation.id)}
                  className="ml-4"
                >
                  <Eye className="w-4 h-4" />
                  View
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
