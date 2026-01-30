import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { remindersApi } from '@services/api';
import { Plus, Edit, Trash2, Bell, Clock } from 'lucide-react';
import { format } from 'date-fns';
import ReminderModal from './ReminderModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';

export default function RemindersTab() {
  const { symbol } = useCurrency();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<any>(null);

  const { data: remindersResponse, isLoading } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => remindersApi.getAll(),
  });

  const reminders = Array.isArray(remindersResponse)
    ? remindersResponse
    : remindersResponse?.data || [];

  const deleteMutation = useMutation({
    mutationFn: remindersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (error: any) => {
      console.error('Failed to delete reminder:', error);
      alert(error?.response?.data?.message || 'Failed to delete reminder. Please try again.');
    },
  });

  const dismissMutation = useMutation({
    mutationFn: remindersApi.dismiss,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
    onError: (error: any) => {
      console.error('Failed to dismiss reminder:', error);
      alert(error?.response?.data?.message || 'Failed to dismiss reminder. Please try again.');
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
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Reminders</h2>
          <p className="text-sm text-gray-600">Set up payment and bill reminders</p>
        </div>
        <button
          onClick={() => {
            setSelectedReminder(null);
            setIsModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Reminder
        </button>
      </div>

      {isLoading ? (
        <p className="py-8 text-center text-gray-500">Loading reminders...</p>
      ) : reminders?.length === 0 ? (
        <p className="py-8 text-center text-gray-500">No reminders yet. Add your first reminder!</p>
      ) : (
        <div className="mt-4 space-y-3">
          {reminders?.map((reminder: any) => (
            <div
              key={reminder.id}
              className="flex flex-col gap-3 rounded-lg border p-4 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100">
                  {reminder.frequency === 'once' ? (
                    <Bell className="h-5 w-5 text-blue-600" />
                  ) : (
                    <Clock className="h-5 w-5 text-blue-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 break-words">{reminder.title}</p>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm text-gray-500">
                    <span>{format(new Date(reminder.reminderDate), 'MMM dd, yyyy')}</span>
                    <span className="hidden sm:inline">•</span>
                    <span className="capitalize">{reminder.frequency}</span>
                    {reminder.amount && (
                      <>
                        <span className="hidden sm:inline">•</span>
                        <span>
                          {symbol()}
                          {Number(reminder.amount).toFixed(2)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 sm:flex-shrink-0">
                {reminder.status === 'active' && (
                  <button
                    onClick={() => handleDismiss(reminder.id)}
                    className="rounded-lg border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    Dismiss
                  </button>
                )}
                <button
                  onClick={() => handleEdit(reminder)}
                  className="rounded p-2 text-blue-600 hover:bg-blue-50"
                  aria-label="Edit reminder"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(reminder.id)}
                  className="rounded p-2 text-red-600 hover:bg-red-50"
                  aria-label="Delete reminder"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ReminderModal
        isOpen={isModalOpen}
        reminder={selectedReminder}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedReminder(null);
        }}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
