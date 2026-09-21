import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle, Loader2, SkipForward } from 'lucide-react';
import StatementUpload from '@/components/statements/StatementUpload';
import { TransactionMatching } from './TransactionMatching';
import { ReconciliationSummary } from './ReconciliationSummary';
import { useReconciliation } from '../hooks/useReconciliation';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';

interface ReconciliationWizardProps {
  accountId: string;
  accountName: string;
  accountBalance?: number;
  reconciliationId?: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const firstOfMonthIso = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};

export const ReconciliationWizard: React.FC<ReconciliationWizardProps> = ({
  accountId,
  accountName,
  accountBalance,
  reconciliationId: initialReconciliationId,
}) => {
  const navigate = useNavigate();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  // Resuming an in-progress reconciliation already has its setup done, so skip
  // straight to matching instead of making the user re-walk step 1.
  const [currentStep, setCurrentStep] = useState(initialReconciliationId ? 2 : 1);
  const [reconciliationId, setReconciliationId] = useState<string | undefined>(
    initialReconciliationId,
  );
  const [startData, setStartData] = useState({
    startDate: firstOfMonthIso(),
    endDate: todayIso(),
    // Statement balance is a non-negative magnitude (how it reads on the paper
    // statement), but the account's own balance can be negative for
    // liabilities like credit cards, so normalize the sign on prefill.
    statementBalance: accountBalance !== undefined ? String(Math.abs(accountBalance)) : '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const {
    reconciliation,
    startReconciliation,
    matchTransaction,
    unmatchTransaction,
    completeReconciliation,
    cancelReconciliation,
    isLoading,
  } = useReconciliation(reconciliationId);

  const steps = [
    { number: 1, title: 'Setup', description: 'Details & statement upload' },
    { number: 2, title: 'Match', description: 'Review and match transactions' },
    { number: 3, title: 'Complete', description: 'Review and finish' },
  ];

  const validateStartData = () => {
    const errors: Record<string, string> = {};
    if (!startData.startDate) errors.startDate = 'Start date is required';
    if (!startData.endDate) errors.endDate = 'End date is required';
    else if (startData.startDate && startData.endDate < startData.startDate) {
      errors.endDate = 'End date must be on or after the start date';
    }
    if (!startData.statementBalance) {
      errors.statementBalance = 'Statement balance is required';
    } else if (Number.isNaN(parseFloat(startData.statementBalance))) {
      errors.statementBalance = 'Enter a valid number';
    } else if (parseFloat(startData.statementBalance) < 0) {
      errors.statementBalance = 'Enter the balance as shown on your statement (a positive number)';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleStart = async () => {
    if (!validateStartData()) return;

    try {
      const result = await startReconciliation({
        accountId,
        startDate: startData.startDate,
        endDate: startData.endDate,
        statementBalance: parseFloat(startData.statementBalance),
      });
      // Stay on step 1: it now renders the statement upload instead of the form.
      setReconciliationId(result.id);
    } catch (error) {
      console.error('Failed to start reconciliation:', error);
    }
  };

  // The backend has no separate "statement transaction" record to match
  // against — a match just marks one of the account's own transactions as
  // cleared, so `transactionId` doubles as the (unused-server-side but
  // required) reconciliationTransactionId.
  const handleMatch = async (transactionId: string) => {
    if (!reconciliationId) return;

    try {
      await matchTransaction({
        reconciliationId,
        data: {
          reconciliationTransactionId: transactionId,
          transactionId,
          isManual: true,
        },
      });
    } catch (error) {
      console.error('Failed to match transaction:', error);
    }
  };

  const handleMatchAll = async () => {
    if (!reconciliationId || !reconciliation?.availableTransactions?.length) return;

    for (const tx of reconciliation.availableTransactions) {
      try {
        await matchTransaction({
          reconciliationId,
          data: {
            reconciliationTransactionId: tx.id,
            transactionId: tx.id,
            isManual: true,
          },
        });
      } catch (error) {
        console.error('Failed to mark transaction cleared:', error);
        break;
      }
    }
  };

  const handleUnmatch = async (reconciliationLineId: string) => {
    if (!reconciliationId) return;

    try {
      await unmatchTransaction({
        reconciliationId,
        data: { reconciliationTransactionId: reconciliationLineId },
      });
    } catch (error) {
      console.error('Failed to unmatch transaction:', error);
    }
  };

  const handleComplete = async () => {
    if (!reconciliationId) return;

    try {
      await completeReconciliation({
        reconciliationId,
        data: {},
      });
      navigate('/accounts');
    } catch (error) {
      console.error('Failed to complete reconciliation:', error);
    }
  };

  // Completing locks in the account's reconciled balance and can't be undone
  // from this wizard, so it gets the same confirm-before-you-commit treatment
  // as cancelling rather than firing straight off a single click.
  const handleCompleteClick = () => {
    confirm({
      title: 'Complete Reconciliation',
      message:
        "This finalizes the reconciliation and updates the account's last-reconciled balance. You won't be able to add or remove matches afterward.",
      variant: 'success',
      confirmLabel: 'Complete Reconciliation',
      onConfirm: handleComplete,
    });
  };

  const handleCancel = async () => {
    if (!reconciliationId) {
      navigate('/accounts');
      return;
    }

    confirm({
      title: 'Cancel Reconciliation',
      message: 'Are you sure you want to cancel this reconciliation? All progress will be lost.',
      variant: 'danger',
      confirmLabel: 'Cancel Reconciliation',
      onConfirm: async () => {
        try {
          await cancelReconciliation(reconciliationId);
          navigate('/accounts');
        } catch (error) {
          console.error('Failed to cancel reconciliation:', error);
        }
      },
    });
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Reconcile Account</h1>
        <p className="text-muted-foreground">{accountName}</p>
      </div>

      {/* Stepper */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <React.Fragment key={step.number}>
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-bold ${
                    currentStep > step.number
                      ? 'bg-success text-success-foreground'
                      : currentStep === step.number
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/10 text-muted-foreground'
                  }`}
                >
                  {currentStep > step.number ? <CheckCircle className="w-6 h-6" /> : step.number}
                </div>
                <div className="mt-2 text-center">
                  <div className="text-sm font-medium text-foreground">{step.title}</div>
                  <div className="text-xs text-muted-foreground">{step.description}</div>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-4 rounded ${
                    currentStep > step.number ? 'bg-success/10' : 'bg-muted/10'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-card rounded-lg shadow-card-hover p-6">
        {currentStep === 1 && !reconciliationId && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Start Reconciliation</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Enter the period and ending balance from your statement, then upload it on the same
                screen.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                id="start-date"
                label="Start Date"
                type="date"
                value={startData.startDate}
                onChange={(e) => {
                  setStartData({ ...startData, startDate: e.target.value });
                  clearFieldError('startDate');
                }}
                errorMessage={fieldErrors.startDate}
                required
              />
              <FormInput
                id="end-date"
                label="End Date"
                type="date"
                value={startData.endDate}
                onChange={(e) => {
                  setStartData({ ...startData, endDate: e.target.value });
                  clearFieldError('endDate');
                }}
                errorMessage={fieldErrors.endDate}
                required
              />
            </div>
            <FormInput
              id="statement-balance"
              label="Statement Balance"
              helperText={
                accountBalance !== undefined
                  ? "Pre-filled from the account's current balance — adjust to match your statement."
                  : undefined
              }
              type="number"
              step="0.01"
              min="0"
              value={startData.statementBalance}
              onChange={(e) => {
                setStartData({ ...startData, statementBalance: e.target.value });
                clearFieldError('statementBalance');
              }}
              errorMessage={fieldErrors.statementBalance}
              placeholder="0.00"
              required
            />
            <div className="flex justify-between pt-4">
              <Button onClick={handleCancel} variant="outline" disabled={isLoading}>
                Cancel
              </Button>
              <Button
                onClick={handleStart}
                disabled={isLoading}
                variant="default"
                className="flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    Start Reconciliation
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {currentStep === 1 && reconciliationId && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-foreground">Upload Statement</h2>
            <StatementUpload
              accountId={accountId}
              accountName={accountName}
              onSuccess={() => setCurrentStep(2)}
            />
            <div className="flex justify-between pt-4">
              <Button variant="destructive" onClick={handleCancel} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                onClick={() => setCurrentStep(2)}
                variant="ghost"
                className="flex items-center gap-2 text-muted-foreground"
              >
                Skip &mdash; match manually
                <SkipForward className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {currentStep === 2 && reconciliation && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-foreground">Match Transactions</h2>
            <TransactionMatching
              reconciliation={reconciliation}
              onMatch={handleMatch}
              onUnmatch={handleUnmatch}
              onMatchAll={handleMatchAll}
              isLoading={isLoading}
            />
            <div className="flex justify-between pt-4">
              <Button
                onClick={() => setCurrentStep(1)}
                variant="outline"
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
              <Button
                onClick={() => setCurrentStep(3)}
                variant="default"
                className="flex items-center gap-2"
              >
                Review
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {currentStep === 3 && reconciliation && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-foreground">Review & Complete</h2>
            <ReconciliationSummary
              reconciliation={reconciliation}
              onComplete={handleCompleteClick}
              onCancel={handleCancel}
              isCompleting={isLoading}
            />
            <div className="flex justify-between pt-4">
              <Button
                onClick={() => setCurrentStep(2)}
                variant="outline"
                className="flex items-center gap-2"
                disabled={isLoading}
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Matching
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Dialog */}
      <ConfirmDialog {...confirmState} onClose={closeConfirm} isLoading={isLoading} />
    </div>
  );
};
