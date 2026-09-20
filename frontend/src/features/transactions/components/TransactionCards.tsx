import { format } from 'date-fns';
import { ArrowUpRight, ArrowDownRight, CheckCircle, AlertCircle } from 'lucide-react';
import { VirtualCardList } from '@/components/virtual';
import { useCurrency } from '@/hooks/useCurrency';
import { QuickMarkDropdown } from './QuickMarkDropdown';
import { ConfigDrivenActionMenu } from '@/components/transaction/ConfigDrivenActionMenu';
import { getFilteredActions, TRANSACTION_CARD_ACTIONS } from '@/config/transaction-actions.config';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Transaction } from '@/types/entities';

interface TransactionCardsProps {
  transactions: Transaction[];
  getCategoryName: (categoryId: string) => string;
  getAccountName: (accountId: string) => string;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  onHistory: (transaction: Transaction) => void;
  onUnmerge?: (id: string) => void;
  onVerify?: (transaction: Transaction) => void;
  onRowClick?: (transaction: Transaction) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectOne?: (id: string) => void;
  onAddFirst?: () => void;
  fullPageEmptyState?: boolean;
}

export default function TransactionCards({
  transactions,
  getCategoryName,
  getAccountName,
  onEdit,
  onDelete,
  onHistory,
  onUnmerge,
  onVerify,
  onRowClick,
  selectable,
  selectedIds = [],
  onSelectOne,
  onAddFirst,
  fullPageEmptyState,
}: TransactionCardsProps) {
  const { formatLocale } = useCurrency();

  if (transactions.length === 0) {
    return (
      <EmptyState
        size="sm"
        title="No transactions found"
        description="Add your first transaction to get started."
        action={
          onAddFirst ? { label: 'Add Your First Transaction', onClick: onAddFirst } : undefined
        }
        fullPage={fullPageEmptyState}
      />
    );
  }

  // Use virtual scrolling for large datasets (>50 items on mobile)
  const useVirtualScrolling = transactions.length > 50;

  // Render card content
  const renderCard = (transaction: Transaction) => {
    const isIncome = transaction.type === 'income';
    const isSelected = selectedIds.includes(transaction.id);
    const isMerged = transaction.isMerged;

    return (
      <div
        className={`rounded-lg border bg-card p-4 shadow-card transition-all ${
          isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border'
        }`}
      >
        {/* Main Content */}
        <div className="flex items-start justify-between gap-3">
          {/* Left: Checkbox + Icon + Info */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {/* Checkbox for selection */}
            {selectable && onSelectOne && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onSelectOne(transaction.id)}
                className="mt-1 h-5 w-5 flex-shrink-0 rounded border-border text-primary focus:ring-ring"
                aria-label={`Select transaction ${transaction.description}`}
              />
            )}

            {/* Type Icon */}
            <div
              className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
                isIncome ? 'bg-success/10' : 'bg-destructive/10'
              }`}
            >
              {isIncome ? (
                <ArrowUpRight className="h-5 w-5 text-success" />
              ) : (
                <ArrowDownRight className="h-5 w-5 text-destructive" />
              )}
            </div>

            {/* Transaction Info */}
            <div
              className="flex-1 min-w-0 cursor-pointer"
              onClick={() => onRowClick?.(transaction)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-foreground truncate">
                    {transaction.description}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {getCategoryName(transaction.categoryId || '')}
                  </p>
                </div>

                {/* Amount */}
                <div className="text-right flex-shrink-0">
                  <p
                    className={`text-lg font-semibold ${
                      isIncome ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatLocale(Math.abs(transaction.amount), transaction.currency as any)}
                  </p>
                </div>
              </div>

              {/* Secondary Info */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{getAccountName(transaction.accountId || '')}</span>
                <span>•</span>
                <span>{format(new Date(transaction.date), 'MMM dd, yyyy')}</span>
                {isMerged && transaction.mergedTransactions && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-primary">
                      <CheckCircle className="h-3 w-3" />
                      Merged ({transaction.mergedTransactions.length})
                    </span>
                  </>
                )}
                <span>•</span>
                {transaction.reviewRequired ? (
                  <span className="flex items-center gap-1 text-warning">
                    <AlertCircle className="h-3 w-3" />
                    Needs verification
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          {/* Quick Mark */}
          <QuickMarkDropdown transaction={transaction as any} variant="button" />

          {/* Config-driven action menu */}
          <ConfigDrivenActionMenu
            actions={getFilteredActions(TRANSACTION_CARD_ACTIONS, transaction, {
              onHistory: !!transaction.hasHistory && !!onHistory,
              onUnmerge: isMerged && !!onUnmerge,
            })}
            transaction={transaction}
            onAction={(actionId: string) => {
              switch (actionId) {
                case 'verify':
                  onVerify?.(transaction);
                  break;
                case 'edit':
                  onEdit(transaction);
                  break;
                case 'delete':
                  onDelete(transaction.id);
                  break;
                case 'history':
                  onHistory?.(transaction);
                  break;
                case 'unmerge':
                  onUnmerge?.(transaction.id);
                  break;
              }
            }}
            variant="button"
            size="sm"
          />
        </div>
      </div>
    );
  };

  // Use VirtualCardList for large datasets
  if (useVirtualScrolling) {
    return (
      <VirtualCardList
        items={transactions}
        renderCard={renderCard}
        keyExtractor={(transaction) => transaction.id}
        cardHeight={180}
        height="calc(100vh - 300px)"
        enableDynamicSize={true}
        overscan={5}
        gap={12}
        selectable={selectable}
        selectedIds={selectedIds}
        onSelectCard={onSelectOne}
        className="space-y-3"
      />
    );
  }

  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  // Regular rendering for smaller datasets
  return (
    <div className="space-y-3">
      {safeTransactions.map((transaction) => (
        <div key={transaction.id}>{renderCard(transaction)}</div>
      ))}
    </div>
  );
}
