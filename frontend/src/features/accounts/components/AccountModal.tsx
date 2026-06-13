import { accountsApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { usePreferencesStore } from '@stores/preferencesStore';
import { AccountFormData } from '@/types/account.types';
import { getAccountFormConfig } from '../config/accountFormConfig';

interface AccountModalProps {
  account?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function AccountModal({ account, isOpen, onClose }: AccountModalProps) {
  const userCurrency = usePreferencesStore((state) => state.preferences.currency);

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
      transform={(data) => ({
        ...data,
        currency: data.currency || userCurrency,
      })}
    />
  );
}
