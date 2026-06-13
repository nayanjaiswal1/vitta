/**
 * Account modal state management
 * Uses discriminated union to prevent invalid state combinations
 */

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
import { AccountModalState, AccountWithStatus } from '@/types/account.types';

/**
 * Modal state management with type-safe discriminated union
 * Prevents bugs like "edit mode without selected account"
 */
export function useAccountModal() {
  const [modalState, setModalState] = useState<AccountModalState>({
    mode: 'closed',
  });

  // Only fetch when in edit mode
  const { data: accountData, isLoading: isLoadingAccount } = useQuery({
    queryKey: ['account', modalState.mode === 'edit' ? modalState.accountId : null],
    queryFn: () =>
      modalState.mode === 'edit' ? accountsApi.getOne(modalState.accountId) : Promise.resolve(null),
    enabled: modalState.mode === 'edit',
  });

  const openCreateModal = useCallback(() => {
    setModalState({ mode: 'create' });
  }, []);

  const openEditModal = useCallback((account: AccountWithStatus) => {
    setModalState({ mode: 'edit', accountId: account.id, account });
  }, []);

  const closeModal = useCallback(() => {
    setModalState({ mode: 'closed' });
  }, []);

  return {
    modalState,
    accountData: modalState.mode === 'edit' ? (accountData ?? null) : null,
    isLoadingAccount,
    openCreateModal,
    openEditModal,
    closeModal,
  };
}
