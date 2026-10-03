import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { remindersApi } from '@services/api';
import { Plus, Edit, Trash2, Bell, Clock } from 'lucide-react';
import { format } from 'date-fns';
import ReminderModal from './ReminderModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/design-system';
import { QueryBoundary } from '@/design-system';
import { SettingsSection, SettingsListItem } from './SettingsSection';
import { useQueryArray } from '@/hooks/useQueryArray';
import { toast } from 'react-hot-toast';
import { getAxiosErrorMessage } from '@/utils/response';

export default function RemindersTab() {
  const { symbol } = useCurrency();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<any>(null);

  const {
    data: reminders,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQueryArray({
    queryKey: ['reminders'],
    queryFn: () => remindersApi.getAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: remindersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (error) => {
      toast.error(getAxiosErrorMessage(error, 'Failed to delete reminder. Please try again.'));
    },
  });

  const dismissMutation = useMutation({
    mutationFn: remindersApi.dismiss,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (error) => {
      toast.error(getAxiosErrorMessage(error, 'Failed to dismiss reminder. Please try again.'));
    },
  });

  const handleEdit = (reminder: any) => {
    setSelectedReminder(reminder);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Reminder',
      message: 'Are you sure you want to delete this reminder? This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  const handleDismiss = async (id: string) => {
    await dismissMutation.mutateAsync(id);
  };

  return (
    <>
      <SettingsSection
        title={reminders?.length ? `${reminders.length} reminders` : 'Reminders'}
        flush
        action={
          <Button
            onClick={() => {
              setSelectedReminder(null);
              setIsModalOpen(true);
            }}
            size="sm"
          >
            <Plus className="h-4 w-4" />
            Add reminder
          </Button>
        }
      >
        <QueryBoundary
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          data={reminders}
          onRetry={refetch}
          loadingMessage="Loading reminders..."
          errorTitle="Failed to load reminders"
          empty={{ icon: Bell, title: 'No reminders yet. Add your first reminder!' }}
        >
          {(list) => (
            <div>
              {list.map((reminder: any) => (
                <SettingsListItem key={reminder.id}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      {reminder.frequency === 'once' ? (
                        <Bell className="h-4 w-4" />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {reminder.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {format(new Date(reminder.reminderDate), 'MMM dd, yyyy')} ·{' '}
                        <span className="capitalize">{reminder.frequency}</span>
                        {reminder.amount && ` · ${symbol()}${Number(reminder.amount).toFixed(2)}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {reminder.status === 'active' && (
                      <Button
                        onClick={() => handleDismiss(reminder.id)}
                        variant="outline"
                        size="sm"
                      >
                        Dismiss
                      </Button>
                    )}
                    <Button
                      onClick={() => handleEdit(reminder)}
                      variant="ghost"
                      size="icon"
                      aria-label="Edit reminder"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => handleDelete(reminder.id)}
                      variant="ghost"
                      size="icon"
                      aria-label="Delete reminder"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </SettingsListItem>
              ))}
            </div>
          )}
        </QueryBoundary>
      </SettingsSection>

      <ReminderModal
        isOpen={isModalOpen}
        reminder={selectedReminder}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedReminder(null);
        }}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </>
  );
}
