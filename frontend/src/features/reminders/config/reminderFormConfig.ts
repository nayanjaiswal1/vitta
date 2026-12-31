import { z } from 'zod';
import { FormConfig } from '@/types/form.types';
import { format, parseISO } from 'date-fns';

export const reminderSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  amount: z.number().positive().optional(),
  dueDate: z.string().min(1, 'Due date is required'),
  description: z.string().optional(),
});

export type ReminderFormData = z.infer<typeof reminderSchema>;

export function getReminderFormConfig(reminder?: any): FormConfig<ReminderFormData> {
  return {
    title: reminder ? 'Edit Reminder' : 'Add Reminder',
    description: 'Get reminded before a bill or payment is due',
    sections: [
      {
        fields: [
          {
            name: 'title',
            label: 'Reminder Title',
            type: 'text',
            required: true,
            placeholder: 'e.g., Electricity Bill, Rent Payment',
          },
        ],
      },
      {
        fields: [
          {
            name: 'amount',
            label: 'Amount',
            type: 'currency',
            placeholder: '0.00',
            description: 'Optional: Expected amount for this reminder',
          },
          {
            name: 'dueDate',
            label: 'Due date',
            type: 'date',
            required: true,
          },
        ],
        columns: 2,
      },
      {
        fields: [
          {
            name: 'description',
            label: 'Notes',
            type: 'textarea',
            placeholder: 'Add any additional notes...',
            rows: 3,
          },
        ],
      },
    ],
    schema: reminderSchema,
    defaultValues: {
      title: reminder?.title || '',
      amount: reminder?.amount || undefined,
      dueDate: format(reminder?.dueDate ? parseISO(reminder.dueDate) : new Date(), 'yyyy-MM-dd'),
      description: reminder?.description || '',
    },
  };
}
