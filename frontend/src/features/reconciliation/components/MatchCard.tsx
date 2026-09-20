import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface MatchCardTransaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type?: 'income' | 'expense' | 'transfer';
  merchantName?: string | null;
}

interface MatchCardProps {
  transaction: MatchCardTransaction;
  matched: boolean;
  matchConfidence?: string | null;
  reconciliationLineId?: string;
  onMatch?: (transactionId: string) => void;
  onUnmatch?: (reconciliationLineId: string) => void;
  disabled?: boolean;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  transaction,
  matched,
  matchConfidence,
  reconciliationLineId,
  onMatch,
  onUnmatch,
  disabled = false,
}) => {
  const { symbol } = useCurrency();
  const isExpense = transaction.type === 'expense';

  const getConfidenceBadge = (confidence?: string | null) => {
    if (!confidence) return null;

    const variants: Record<string, 'success' | 'info' | 'warning' | 'error' | 'default'> = {
      exact: 'success',
      high: 'info',
      medium: 'warning',
      low: 'error',
      manual: 'default',
    };

    return <Badge variant={variants[confidence] || 'default'}>{confidence.toUpperCase()}</Badge>;
  };

  return (
    <Card
      variant="default"
      className={cn('p-4', matched ? 'border-success/30 bg-success/5' : 'border-border bg-card')}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {matched ? (
              <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            )}
            <span className="font-medium text-foreground truncate">
              {transaction.merchantName || transaction.description}
            </span>
            {matched && getConfidenceBadge(matchConfidence)}
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground ml-7">
            <span className={cn('font-medium', isExpense ? 'text-destructive' : 'text-success')}>
              {isExpense ? '-' : '+'}
              {symbol()}
              {Math.abs(transaction.amount).toFixed(2)}
            </span>
            <span>{new Date(transaction.date).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="flex-shrink-0">
          {matched ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => reconciliationLineId && onUnmatch?.(reconciliationLineId)}
              disabled={disabled}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              Unmatch
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onMatch?.(transaction.id)}
              disabled={disabled}
            >
              Mark Cleared
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
