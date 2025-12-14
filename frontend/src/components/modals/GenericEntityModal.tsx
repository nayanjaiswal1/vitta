/**
 * Generic entity modal wrapper
 * Provides consistent modal behavior for create/edit operations
 */

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import { FormConfig } from '@/lib/form/types';
import { AlertCircle } from 'lucide-react';

export interface GenericEntityModalProps<T> {
  /**
   * Whether the modal is open
   */
  open: boolean;

  /**
   * Callback when modal should close
   */
  onClose: () => void;

  /**
   * Entity being edited (null for create mode)
   */
  entity?: T | null;

  /**
   * Form configuration
   */
  formConfig: FormConfig<T>;

  /**
   * Submit handler
   */
  onSubmit: (data: T) => Promise<void> | void;

  /**
   * Modal title (overrides form config title)
   */
  title?: string;

  /**
   * Loading state
   */
  loading?: boolean;

  /**
   * Error message to display
   */
  error?: string | null;

  /**
   * Custom submit button label
   */
  submitLabel?: string;

  /**
   * Show cancel button
   */
  showCancel?: boolean;

  /**
   * Warn about unsaved changes
   */
  warnUnsavedChanges?: boolean;

  /**
   * Custom width
   */
  width?: 'sm' | 'md' | 'lg' | 'xl' | 'full';

  /**
   * Additional content to render above the form
   */
  headerContent?: React.ReactNode;

  /**
   * Additional content to render below the form
   */
  footerContent?: React.ReactNode;
}

/**
 * Generic modal for entity CRUD operations
 *
 * Features:
 * - Form protection (warns on unsaved changes)
 * - Loading states
 * - Error handling
 * - Consistent styling
 * - Configurable layout
 *
 * @example
 * ```tsx
 * <GenericEntityModal
 *   open={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   entity={selectedAccount}
 *   formConfig={accountFormConfig}
 *   onSubmit={handleSubmit}
 *   title="Edit Account"
 * />
 * ```
 */
export function GenericEntityModal<T extends Record<string, any>>({
  open,
  onClose,
  entity,
  formConfig,
  onSubmit,
  title,
  loading = false,
  error = null,
  submitLabel,
  showCancel = true,
  warnUnsavedChanges = true,
  width = 'md',
  headerContent,
  footerContent,
}: GenericEntityModalProps<T>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isEditMode = !!entity;
  const modalTitle = title || (isEditMode ? formConfig.title : `Create ${formConfig.title}`);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setHasUnsavedChanges(false);
      setLocalError(null);
      setIsSubmitting(false);
    }
  }, [open]);

  // Update form config with entity data for edit mode
  const effectiveFormConfig: FormConfig<T> = {
    ...formConfig,
    defaultValues: entity || formConfig.defaultValues,
  };

  const handleSubmit = async (data: T) => {
    setLocalError(null);
    setIsSubmitting(true);

    try {
      await onSubmit(data);
      setHasUnsavedChanges(false);
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (warnUnsavedChanges && hasUnsavedChanges) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to close?',
      );
      if (!confirmed) return;
    }
    onClose();
  };

  const widthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-full',
  };

  const displayError = error || localError;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={widthClasses[width]}>
        <DialogHeader>
          <DialogTitle>{modalTitle}</DialogTitle>
        </DialogHeader>

        {headerContent && <div className="mb-4">{headerContent}</div>}

        {displayError && (
          <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/20 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive font-medium">{displayError}</p>
            </div>
          </div>
        )}

        <ConfigurableForm
          config={effectiveFormConfig}
          onSubmit={handleSubmit}
          isLoading={isSubmitting || loading}
          submitLabel={submitLabel || (isEditMode ? 'Save Changes' : 'Create')}
          onFormChange={() => setHasUnsavedChanges(true)}
          showCancel={showCancel}
          onCancel={handleClose}
        />

        {footerContent && <div className="mt-4">{footerContent}</div>}
      </DialogContent>
    </Dialog>
  );
}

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
