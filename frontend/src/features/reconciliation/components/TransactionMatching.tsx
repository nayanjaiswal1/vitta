import React from 'react';
import { MatchCard } from './MatchCard';
import { AlertCircle, CheckCircle, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TransactionMatchingProps {
  reconciliation: any;
  onMatch: (transactionId: string) => void;
  onUnmatch: (reconciliationLineId: string) => void;
  onMatchAll?: () => void;
  isLoading?: boolean;
}

export const TransactionMatching: React.FC<TransactionMatchingProps> = ({
  reconciliation,
  onMatch,
  onUnmatch,
  onMatchAll,
  isLoading,
}) => {
  const availableTransactions = reconciliation?.availableTransactions || [];
  const reconciliationLines = reconciliation?.reconciliationLines || [];
  const matchedCount = reconciliation?.matchedCount ?? reconciliationLines.length;
  const unmatchedCount = reconciliation?.unmatchedCount ?? availableTransactions.length;
  const totalCount = reconciliation?.statementTransactionCount ?? matchedCount + unmatchedCount;

  const matchRate = totalCount ? Math.round((matchedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card p-4 rounded-lg shadow border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Transactions</p>
              <p className="text-2xl font-bold text-foreground">{totalCount}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-muted-foreground" />
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow border border-success/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Cleared</p>
              <p className="text-2xl font-bold text-success">{matchedCount}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow border border-warning/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Not Yet Cleared</p>
              <p className="text-2xl font-bold text-warning">{unmatchedCount}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-warning" />
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-card p-4 rounded-lg shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground">Matching Progress</span>
          <span className="text-sm font-medium text-foreground">{matchRate}%</span>
        </div>
        <div className="w-full bg-muted/10 rounded-full h-2.5">
          <div
            className="bg-success/10 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${matchRate}%` }}
          ></div>
        </div>
      </div>

      {/* Unmatched Transactions */}
      {availableTransactions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-warning" />
              Not Yet Cleared ({availableTransactions.length})
            </h3>
            {onMatchAll && (
              <Button
                variant="outline"
                size="sm"
                onClick={onMatchAll}
                disabled={isLoading}
                className="flex items-center gap-2"
              >
                <CheckCheck className="w-4 h-4" />
                Mark All Cleared
              </Button>
            )}
          </div>
          <div className="space-y-3">
            {availableTransactions.map((tx: any) => (
              <MatchCard
                key={tx.id}
                transaction={tx}
                matched={false}
                onMatch={onMatch}
                disabled={isLoading}
              />
            ))}
          </div>
        </div>
      )}

      {/* Matched Transactions */}
      {reconciliationLines.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success" />
            Cleared ({reconciliationLines.length})
          </h3>
          <div className="space-y-3">
            {reconciliationLines.map((line: any) => (
              <MatchCard
                key={line.id}
                transaction={line.transaction}
                matched
                matchConfidence={line.matchConfidence}
                reconciliationLineId={line.id}
                onUnmatch={onUnmatch}
                disabled={isLoading}
              />
            ))}
          </div>
        </div>
      )}

      {totalCount === 0 && (
        <div className="text-center py-12 bg-muted rounded-lg">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">
            No transactions found on this account for the reconciliation period yet.
          </p>
        </div>
      )}
    </div>
  );
};
