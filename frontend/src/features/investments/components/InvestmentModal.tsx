import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { accountsApi, investmentsApi } from '@services/api';
import { QueryBoundary } from '@/design-system';
import { extractArrayData } from '@/utils/response';
import type { Account } from '@/types/entities';
import type { Investment } from '@/types';
import Modal from '@components/ui/Modal';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { useEntityForm } from '@hooks/useEntityForm';
import { useFormProtection } from '@hooks/useFormProtection';
import { getInvestmentFormConfig, InvestmentFormData } from '../config/investmentFormConfig';
import { queryKeys } from '@/lib/queryKeys';

interface InvestmentModalProps {
  investment?: Investment;
  isOpen: boolean;
  onClose: () => void;
}

export default function InvestmentModal({ investment, isOpen, onClose }: InvestmentModalProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const accounts = useQuery({
    queryKey: queryKeys.accounts.list(),
    queryFn: () => accountsApi.getAll(),
    enabled: isOpen,
  });

  // Form protection to prevent accidental data loss
  const { setIsDirty, checkBeforeClose, reset } = useFormProtection({
    confirmMessage: 'You have unsaved changes. Are you sure you want to close this form?',
  });

  const { handleSubmit, isLoading } = useEntityForm<InvestmentFormData>({
    api: {
      create: investmentsApi.create,
      update: (id, data) => investmentsApi.update(String(id), data),
    },
    queryKey: [...queryKeys.investments.all],
    entityId: investment?.id,
    onSuccess: () => {
      // Also invalidate portfolio query
      queryClient.invalidateQueries({ queryKey: queryKeys.investments.portfolio() });
      reset(); // Clear dirty state on successful submit
      onClose();
    },
    transform: (data) => ({
      ...data,
      symbol: data.symbol || null,
      quantity: data.quantity || undefined,
      notes: data.notes || null,
    }),
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={investment ? 'Edit Investment' : 'Add Investment'}
      description="Track your investment portfolio"
      size="xl"
      onBeforeClose={checkBeforeClose}
    >
      {/* The form reads its starting values once, so it waits for the accounts. */}
      <QueryBoundary
        isLoading={accounts.isLoading}
        isError={accounts.isError}
        data={accounts.data}
        onRetry={() => accounts.refetch()}
        isEmpty={(data) => extractArrayData<Account>(data).length === 0}
        showRefetchIndicator={false}
        errorTitle="Couldn't load your accounts"
        empty={{
          title: 'Add an account first',
          description:
            'Every investment is held in an account, such as your broker or demat account.',
          action: { label: 'Add account', onClick: () => navigate('/accounts/new') },
        }}
      >
        {(data) => (
          <ConfigurableForm
            config={getInvestmentFormConfig(extractArrayData<Account>(data), investment)}
            onSubmit={handleSubmit}
            isLoading={isLoading}
            onCancel={onClose}
            submitLabel={investment ? 'Update Investment' : 'Add Investment'}
            onDirtyChange={setIsDirty}
          />
        )}
      </QueryBoundary>
    </Modal>
  );
}
