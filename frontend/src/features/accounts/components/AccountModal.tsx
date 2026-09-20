import { toast } from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { usePreferencesStore } from '@stores/preferencesStore';
import { getAccountFormConfig, AccountFormData } from '../config/accountFormConfig';

interface AccountModalProps {
  account?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function AccountModal({ account, isOpen, onClose }: AccountModalProps) {
  const userCurrency = usePreferencesStore((state) => state.preferences.currency);
  const queryClient = useQueryClient();

  return (
    <EntityCrudModal<AccountFormData>
      entity={account}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getAccountFormConfig(account)}
      api={{
        create: accountsApi.create,
        update: (id, data) => accountsApi.update(String(id), data),
      }}
      queryKey={['accounts']}
      entityName="Account"
      size="lg"
      onSuccess={() => {
        // The account detail page keeps its own ['account', id] cache entry, separate from
        // the ['accounts'] list this modal already invalidates — without this it can keep
        // showing pre-edit data (e.g. currency) after navigating back to it.
        if (account?.id) {
          queryClient.invalidateQueries({ queryKey: ['account', account.id] });
        }
        toast.success(account ? 'Account updated successfully' : 'Account created successfully');
      }}
      onError={(error) =>
        toast.error((error as any)?.response?.data?.message || 'Failed to save account')
      }
      transform={(data) => ({
        ...data,
        currency: data.currency || userCurrency,
      })}
    />
  );
}
