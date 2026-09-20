import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface MatchCardProps {
  statementTransaction: {
    id: string;
    statementAmount: number;
    statementDate: string;
    statementDescription: string;
    matched: boolean;
    matchConfidence?: string;
    confidenceScore?: number;
    transaction?: any;
  };
  onMatch?: (reconciliationTransactionId: string, transactionId: string) => void;
  onUnmatch?: (reconciliationTransactionId: string) => void;
  availableTransactions?: any[];
  disabled?: boolean;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  statementTransaction,
  onMatch,
  onUnmatch,
  availableTransactions = [],
  disabled = false,
}) => {
  const { symbol } = useCurrency();

  const getConfidenceBadge = (confidence?: string, score?: number) => {
    if (!confidence) return null;

    const variants: Record<string, 'success' | 'info' | 'warning' | 'error' | 'default'> = {
      exact: 'success',
      high: 'info',
      medium: 'warning',
      low: 'error',
      manual: 'default',
    };

    return (
      <Badge variant={variants[confidence] || 'default'}>
        {confidence.toUpperCase()} {score ? `(${score.toFixed(0)}%)` : ''}
      </Badge>
    );
  };

  return (
    <Card
      variant="default"
      className={cn(
        'p-4',
        statementTransaction.matched ? 'border-success/30 bg-success/5' : 'border-border bg-card',
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            {statementTransaction.matched ? (
              <CheckCircle className="w-5 h-5 text-success" />
            ) : (
              <XCircle className="w-5 h-5 text-muted-foreground" />
            )}
            <span className="font-medium text-foreground">
              {statementTransaction.statementDescription}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground mb-2">
            <div>
              <span className="font-medium">Amount:</span> {symbol()}
              {Math.abs(statementTransaction.statementAmount).toFixed(2)}
            </div>
            <div>
              <span className="font-medium">Date:</span>{' '}
              {new Date(statementTransaction.statementDate).toLocaleDateString()}
            </div>
          </div>

          {statementTransaction.matchConfidence && (
            <div className="mb-2">
              {getConfidenceBadge(
                statementTransaction.matchConfidence,
                statementTransaction.confidenceScore,
              )}
            </div>
          )}

          {statementTransaction.matched && statementTransaction.transaction && (
            <div className="mt-2 p-2 bg-card rounded border border-success/30">
              <div className="text-xs text-muted-foreground mb-1">Matched Transaction:</div>
              <div className="text-sm">
                <div className="font-medium">{statementTransaction.transaction.description}</div>
                <div className="text-muted-foreground">
                  {symbol()}
                  {Math.abs(statementTransaction.transaction.amount).toFixed(2)} on{' '}
                  {new Date(statementTransaction.transaction.date).toLocaleDateString()}
                </div>
              </div>
            </div>
          )}

          {!statementTransaction.matched && availableTransactions.length > 0 && (
            <div className="mt-2">
              <label className="block text-xs font-medium text-foreground mb-1">
                Select Transaction to Match:
              </label>
              <select
                className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                onChange={(e) => {
                  if (e.target.value && onMatch) {
                    onMatch(statementTransaction.id, e.target.value);
                  }
                }}
                defaultValue=""
                disabled={disabled}
              >
                <option value="">Select a transaction...</option>
                {availableTransactions.map((tx) => (
                  <option key={tx.id} value={tx.id}>
                    {tx.description} - {symbol()}
                    {Math.abs(tx.amount).toFixed(2)} ({new Date(tx.date).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="ml-4">
          {statementTransaction.matched && onUnmatch && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onUnmatch(statementTransaction.id)}
              disabled={disabled}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              Unmatch
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
