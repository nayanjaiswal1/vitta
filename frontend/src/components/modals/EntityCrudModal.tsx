/**
 * EntityCrudModal - Reusable CRUD modal wrapper
 *
 * Eliminates boilerplate for simple entity create/update modals.
 * Handles form protection, entity form logic, and consistent styling.
 *
 * @example
 * ```tsx
 * <EntityCrudModal
 *   entity={selectedTag}
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   formConfig={getTagFormConfig(selectedTag)}
 *   api={{
 *     create: tagsApi.create,
 *     update: (id, data) => tagsApi.update(String(id), data),
 *   }}
 *   queryKey={['tags']}
 *   entityName="Tag"
 * />
 * ```
 */

import { ReactNode } from 'react';
import Modal from '@components/ui/Modal';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { useEntityForm } from '@hooks/useEntityForm';
import { useFormProtection } from '@hooks/useFormProtection';
import { FormConfig } from '@/lib/form/types';

interface EntityCrudModalProps<T> {
  /** Entity being edited (undefined/null for create mode) */
  entity?: T | null;

  /** Modal open state */
  isOpen: boolean;

  /** Close callback */
  onClose: () => void;

  /** Form configuration */
  formConfig: FormConfig<T>;

  /** API methods for create/update */
  api: {
    create: (data: Partial<T>) => Promise<any>;
    update: (id: string | number, data: Partial<T>) => Promise<any>;
  };

  /** React Query cache key */
  queryKey: any[];

  /** Entity name for labels (e.g., "Tag", "Category") */
  entityName: string;

  /** Modal size */
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

  /** Additional content above form */
  headerContent?: ReactNode;

  /** Additional content below form */
  footerContent?: ReactNode;

  /** Custom create button label */
  createLabel?: string;

  /** Custom update button label */
  updateLabel?: string;

  /** Success callback */
  onSuccess?: () => void;

  /** Error callback */
  onError?: (error: Error) => void;

  /** Transform data before submission */
  transform?: (data: Partial<T>) => Partial<T>;
}

export function EntityCrudModal<T extends Record<string, any>>({
  entity,
  isOpen,
  onClose,
  formConfig,
  api,
  queryKey,
  entityName,
  size = 'md',
  headerContent,
  footerContent,
  createLabel,
  updateLabel,
  onSuccess,
  onError,
  transform,
}: EntityCrudModalProps<T>) {
  const isEditMode = !!entity;

  // Form protection to prevent accidental data loss
  const { setIsDirty, checkBeforeClose, reset } = useFormProtection({
    confirmMessage: 'You have unsaved changes. Are you sure you want to close this form?',
  });

  // Use entity form hook
  const { handleSubmit, isLoading } = useEntityForm<T>({
    api,
    queryKey,
    entityId: entity?.id,
    onSuccess: () => {
      reset(); // Clear dirty state on successful submit
      onSuccess?.();
      onClose();
    },
    onError,
    transform,
  });

  const submitLabel = isEditMode
    ? (updateLabel || `Update ${entityName}`)
    : (createLabel || `Create ${entityName}`);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formConfig.title || ''}
      description={formConfig.description}
      size={size}
      onBeforeClose={checkBeforeClose}
    >
      {headerContent}

      <ConfigurableForm
        config={formConfig}
        onSubmit={handleSubmit}
        isLoading={isLoading}
        onCancel={onClose}
        submitLabel={submitLabel}
        onDirtyChange={setIsDirty}
      />

      {footerContent}
    </Modal>
  );
}
