import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAccountById } from '@features/accounts/hooks/useAccountById';
import { reconciliationApi } from '../api/reconciliation.api';
import { ReconciliationWizard } from '../components/ReconciliationWizard';

export const ReconciliationPage: React.FC = () => {
  // Starting fresh: /accounts/:accountId/reconcile gives us the account directly.
  // Resuming: /reconciliation/:reconciliationId only gives us the reconciliation id, so we
  // look up which account it belongs to from the reconciliation record itself.
  const { accountId: accountIdParam, reconciliationId } = useParams<{
    accountId?: string;
    reconciliationId?: string;
  }>();

  const { data: reconciliation, isLoading: isLoadingReconciliation } = useQuery({
    queryKey: ['reconciliation', reconciliationId],
    queryFn: () => reconciliationApi.getReconciliation(reconciliationId!),
    enabled: !!reconciliationId && !accountIdParam,
  });

  const accountId = accountIdParam || reconciliation?.accountId;
  const { data: account, isLoading: isLoadingAccount } = useAccountById(accountId || '');

  if (
    (reconciliationId && !accountIdParam && isLoadingReconciliation) ||
    (accountId && isLoadingAccount)
  ) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <p className="text-muted-foreground">Loading reconciliation...</p>
      </div>
    );
  }

  if (!accountId) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Account Not Specified</h1>
          <p className="text-muted-foreground">Please select an account to reconcile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted py-8 px-4 sm:px-6 lg:px-8">
      <ReconciliationWizard
        accountId={accountId}
        accountName={account?.name || 'Account'}
        accountBalance={account?.balance}
        reconciliationId={reconciliationId}
      />
    </div>
  );
};
