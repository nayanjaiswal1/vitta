import { remindersApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { getReminderFormConfig, ReminderFormData } from '../../reminders/config/reminderFormConfig';

interface ReminderModalProps {
  reminder?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReminderModal({ reminder, isOpen, onClose }: ReminderModalProps) {
  const { currency } = useCurrency();
  return (
    <EntityCrudModal<ReminderFormData>
      entity={reminder}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getReminderFormConfig(reminder)}
      api={{
        create: (data) => remindersApi.create({ ...data, type: 'custom', currency }),
        update: (id, data) => remindersApi.update(String(id), data),
      }}
      queryKey={['reminders']}
      entityName="Reminder"
      size="lg"
    />
  );
}
