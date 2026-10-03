import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import Modal from '@components/ui/Modal';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { useFormProtection } from '@hooks/useFormProtection';
import { usePreferencesStore } from '@stores/preferencesStore';
import { getGroupFormConfig, GroupFormData, GROUP_TYPE } from '../config/groupFormConfig';

interface GroupModalProps {
  group?: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (groupId: string) => void;
}

export default function GroupModal({ group, isOpen, onClose, onSuccess }: GroupModalProps) {
  const queryClient = useQueryClient();
  const formConfig = getGroupFormConfig(group);
  const isEditMode = !!group;
  const userCurrency = usePreferencesStore((state) => state.preferences.currency);

  // Form protection to prevent accidental data loss
  const { setIsDirty, checkBeforeClose, reset } = useFormProtection({
    confirmMessage: 'You have unsaved changes. Are you sure you want to close this form?',
  });

  const createMutation = useMutation({
    mutationFn: groupsApi.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      reset(); // Clear dirty state on successful submit
      if (onSuccess && data?.data?.id) {
        onSuccess(data.data.id);
      } else {
        onClose();
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: GroupFormData) => groupsApi.update(group.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['group', group.id] });
      reset(); // Clear dirty state on successful submit
      onClose();
    },
  });

  const handleSubmit = async (data: GroupFormData) => {
    const currency = data.currency || userCurrency;
    if (isEditMode) {
      return updateMutation.mutateAsync({
        name: data.name,
        description: data.description,
        currency,
      });
    }
    // A person is stored as a two-member group named after them; the user never sees that.
    if (data.type === GROUP_TYPE.ONE_TO_ONE) {
      return createMutation.mutateAsync({
        type: data.type,
        name: data.contactName!.trim(),
        contactEmail: data.contactEmail || undefined,
        currency,
      });
    }
    return createMutation.mutateAsync({
      name: data.name!.trim(),
      description: data.description,
      currency,
    });
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formConfig.title || ''}
      description={formConfig.description}
      size="lg"
      onBeforeClose={checkBeforeClose}
    >
      <ConfigurableForm
        config={formConfig}
        onSubmit={handleSubmit}
        isLoading={isLoading}
        onCancel={onClose}
        submitLabel={group ? 'Save' : 'Create'}
        onDirtyChange={setIsDirty}
      />
    </Modal>
  );
}
