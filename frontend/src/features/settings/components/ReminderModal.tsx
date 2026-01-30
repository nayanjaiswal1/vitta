import { remindersApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { getReminderFormConfig, ReminderFormData } from '../../reminders/config/reminderFormConfig';

interface ReminderModalProps {
  reminder?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReminderModal({ reminder, isOpen, onClose }: ReminderModalProps) {
  return (
    <EntityCrudModal<ReminderFormData>
      entity={reminder}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getReminderFormConfig(reminder)}
      api={{
        create: remindersApi.create,
        update: (id, data) => remindersApi.update(String(id), data),
      }}
      queryKey={['reminders']}
      entityName="Reminder"
      size="lg"
    />
  );
}
