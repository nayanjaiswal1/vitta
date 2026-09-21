import React from 'react';
import { CheckCircle, AlertCircle, DollarSign, Calendar, Loader2 } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface ReconciliationSummaryProps {
  reconciliation: any;
  onComplete?: () => void;
  onCancel?: () => void;
  isCompleting?: boolean;
}

export const ReconciliationSummary: React.FC<ReconciliationSummaryProps> = ({
  reconciliation,
  onComplete,
  onCancel,
  isCompleting = false,
}) => {
  const { symbol } = useCurrency();

  if (!reconciliation) return null;

  const difference = reconciliation.difference || 0;
  const isBalanced = Math.abs(difference) < 0.01;
  const matchRate = reconciliation.statementTransactionCount
    ? Math.round((reconciliation.matchedCount / reconciliation.statementTransactionCount) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className={`p-6 rounded-lg ${
          isBalanced
            ? 'bg-success/10 border border-success/30'
            : 'bg-warning/10 border border-warning/30'
        }`}
      >
        <div className="flex items-start gap-4">
          {isBalanced ? (
            <CheckCircle className="w-8 h-8 text-success flex-shrink-0" />
          ) : (
            <AlertCircle className="w-8 h-8 text-warning flex-shrink-0" />
          )}
          <div className="flex-1">
            <h3
              className={`text-lg font-semibold mb-2 ${
                isBalanced ? 'text-success' : 'text-warning'
              }`}
            >
              {isBalanced ? 'Reconciliation Balanced!' : 'Discrepancy Found'}
            </h3>
            <p className={isBalanced ? 'text-success' : 'text-warning'}>
              {isBalanced
                ? 'Your account is perfectly reconciled. All transactions match the statement.'
                : `There is a difference of ${symbol()}${Math.abs(difference).toFixed(2)} between your account and the statement.`}
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card p-4 rounded-lg shadow border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Statement Balance</p>
              <p className="text-lg font-bold text-foreground">
                {symbol()}
                {reconciliation.statementBalance.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-success/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Reconciled Balance</p>
              <p className="text-lg font-bold text-foreground">
                {symbol()}
                {(reconciliation.reconciledBalance || 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className={`p-2 ${isBalanced ? 'bg-success/10' : 'bg-destructive/10'} rounded-lg`}>
              <AlertCircle
                className={`w-5 h-5 ${isBalanced ? 'text-success' : 'text-destructive'}`}
              />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Difference</p>
              <p
                className={`text-lg font-bold ${isBalanced ? 'text-success' : 'text-destructive'}`}
              >
                {symbol()}
                {Math.abs(difference).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-success/10 rounded-lg">
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Match Rate</p>
              <p className="text-lg font-bold text-foreground">{matchRate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Summary */}
      <div className="bg-card rounded-lg shadow border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">Transaction Summary</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-foreground">
                {reconciliation.statementTransactionCount}
              </p>
              <p className="text-sm text-muted-foreground mt-1">Total Transactions</p>
            </div>
            <div className="text-center p-4 bg-success/10 rounded-lg">
              <p className="text-3xl font-bold text-success">{reconciliation.matchedCount}</p>
              <p className="text-sm text-muted-foreground mt-1">Matched</p>
            </div>
            <div className="text-center p-4 bg-warning/10 rounded-lg">
              <p className="text-3xl font-bold text-warning">{reconciliation.unmatchedCount}</p>
              <p className="text-sm text-muted-foreground mt-1">Unmatched</p>
            </div>
          </div>
        </div>
      </div>

      {/* Date Range */}
      <div className="bg-card p-4 rounded-lg shadow border border-border">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="w-5 h-5" />
          <span className="text-sm">
            Reconciliation Period:{' '}
            <span className="font-medium text-foreground">
              {new Date(reconciliation.startDate).toLocaleDateString()} -{' '}
              {new Date(reconciliation.endDate).toLocaleDateString()}
            </span>
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      {reconciliation.status === 'in_progress' && (
        <div className="flex gap-4 justify-end">
          <Button onClick={onCancel} variant="outline" disabled={isCompleting}>
            Cancel
          </Button>
          <Button
            onClick={onComplete}
            disabled={isCompleting || (reconciliation.unmatchedCount > 0 && !isBalanced)}
            className="bg-success text-success-foreground hover:bg-success/90 flex items-center gap-2"
          >
            {isCompleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Completing...
              </>
            ) : (
              'Complete Reconciliation'
            )}
          </Button>
        </div>
      )}

      {/* Completion Info */}
      {reconciliation.status === 'completed' && reconciliation.completedAt && (
        <div className="bg-success/10 p-4 rounded-lg border border-success/30">
          <div className="flex items-center gap-2 text-success">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm font-medium">
              Reconciliation completed on {new Date(reconciliation.completedAt).toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
