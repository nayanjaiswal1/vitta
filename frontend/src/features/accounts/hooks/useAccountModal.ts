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
    setModalState((prev) => (prev.mode === 'create' ? prev : { mode: 'create' }));
  }, []);

  const openEditModal = useCallback((account: AccountWithStatus) => {
    setModalState((prev) =>
      prev.mode === 'edit' && prev.accountId === account.id
        ? prev
        : { mode: 'edit', accountId: account.id, account },
    );
  }, []);

  /** Opens edit mode from just an id (e.g. a deep-linked URL) — the account query fetches the rest. */
  const openEditModalById = useCallback((accountId: string) => {
    setModalState((prev) =>
      prev.mode === 'edit' && prev.accountId === accountId
        ? prev
        : { mode: 'edit', accountId, account: { id: accountId } as AccountWithStatus },
    );
  }, []);

  const closeModal = useCallback(() => {
    setModalState((prev) => (prev.mode === 'closed' ? prev : { mode: 'closed' }));
  }, []);

  return {
    modalState,
    accountData: modalState.mode === 'edit' ? (accountData ?? null) : null,
    isLoadingAccount,
    openCreateModal,
    openEditModal,
    openEditModalById,
    closeModal,
  };
}
