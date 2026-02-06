import { AlertTriangle, CheckCircle } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { Button } from '@/components/ui/button';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: Date;
  accountName: string;
  categoryName: string;
}

interface MergeConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  primaryTransaction: Transaction;
  duplicateTransactions: Transaction[];
  isLoading?: boolean;
}

export default function MergeConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  primaryTransaction,
  duplicateTransactions,
  isLoading = false,
}: MergeConfirmModalProps) {
  if (!isOpen) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const title = (
    <div className="flex items-center gap-3">
      <AlertTriangle className="h-6 w-6 text-warning" />
      <span className="text-lg font-semibold text-foreground">Confirm Merge</span>
    </div>
  );

  const footer = (
    <>
      <Button
        variant="outline"
        onClick={onClose}
        disabled={isLoading}
      >
        Cancel
      </Button>
      <Button
        onClick={onConfirm}
        disabled={isLoading}
      >
        {isLoading ? 'Merging...' : 'Confirm Merge'}
      </Button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} footer={footer} size="2xl">
      {/* Warning Message */}
      <div className="mb-6 rounded-lg bg-warning/10 border border-warning/30 p-4">
        <div className="flex gap-3">
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
          <div className="text-sm text-foreground">
            <p className="font-medium">
              You are about to merge {duplicateTransactions.length} transaction
              {duplicateTransactions.length !== 1 ? 's' : ''}
            </p>
            <p className="mt-1 text-muted-foreground">
              The duplicate transactions will be marked as merged and removed from your transaction
              list. The primary transaction will remain. You can unmerge within 30 days if needed.
            </p>
          </div>
        </div>
      </div>

      {/* Primary Transaction */}
      <div className="mb-4">
        <h3 className="mb-3 text-sm font-semibold text-foreground uppercase tracking-wide">
          Primary Transaction (Will be kept)
        </h3>
        <div className="rounded-lg border-2 border-success bg-success/10 p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-success" />
                <h4 className="font-semibold text-foreground">{primaryTransaction.description}</h4>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Amount:</span>{' '}
                  <span className="font-medium text-foreground">
                    {formatCurrency(primaryTransaction.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Date:</span>{' '}
                  <span className="font-medium text-foreground">
                    {formatDate(primaryTransaction.date)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Account:</span>{' '}
                  <span className="font-medium text-foreground">
                    {primaryTransaction.accountName}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Category:</span>{' '}
                  <span className="font-medium text-foreground">
                    {primaryTransaction.categoryName}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Duplicate Transactions */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground uppercase tracking-wide">
          Transactions to be Merged (Will be removed)
        </h3>
        <div className="space-y-3">
          {duplicateTransactions.map((transaction) => (
            <div key={transaction.id} className="rounded-lg border border-border bg-muted/50 p-4">
              <h4 className="font-medium text-foreground">{transaction.description}</h4>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Amount:</span>{' '}
                  <span className="font-medium text-foreground">
                    {formatCurrency(transaction.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Date:</span>{' '}
                  <span className="font-medium text-foreground">{formatDate(transaction.date)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Account:</span>{' '}
                  <span className="font-medium text-foreground">{transaction.accountName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Category:</span>{' '}
                  <span className="font-medium text-foreground">{transaction.categoryName}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 rounded-lg bg-primary/10 border border-primary/30 p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm text-foreground">
            <p className="font-medium">What happens next:</p>
            <ul className="mt-2 space-y-1 list-disc list-inside text-muted-foreground">
              <li>The primary transaction will remain in your transaction list</li>
              <li>
                {duplicateTransactions.length} duplicate transaction
                {duplicateTransactions.length !== 1 ? 's' : ''} will be marked as merged
              </li>
              <li>Account balances will be adjusted to remove duplicates</li>
              <li>You can unmerge within 30 days if this was a mistake</li>
            </ul>
          </div>
        </div>
      </div>
    </Modal>
  );
}

