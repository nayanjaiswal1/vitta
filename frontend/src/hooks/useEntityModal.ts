import { useState } from 'react';

/**
 * Hook to manage entity modal state
 *
 * @example
 * ```tsx
 * const accountModal = useEntityModal<Account>();
 *
 * // Open for create
 * accountModal.openCreate();
 *
 * // Open for edit
 * accountModal.openEdit(selectedAccount);
 *
 * // In render
 * <GenericEntityModal
 *   {...accountModal.props}
 *   formConfig={accountFormConfig}
 *   onSubmit={handleSubmit}
 * />
 * ```
 */
export function useEntityModal<T>() {
  const [open, setOpen] = useState(false);
  const [entity, setEntity] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEntity(null);
    setError(null);
    setOpen(true);
  };

  const openEdit = (item: T) => {
    setEntity(item);
    setError(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    // Clear state after animation
    setTimeout(() => {
      setEntity(null);
      setError(null);
    }, 200);
  };

  const setErrorMessage = (message: string) => {
    setError(message);
  };

  return {
    // State
    open,
    entity,
    error,
    isEditMode: !!entity,

    // Actions
    openCreate,
    openEdit,
    close,
    setError: setErrorMessage,

    // Props to spread to GenericEntityModal
    props: {
      open,
      entity,
      error,
      onClose: close,
    },
  };
}
