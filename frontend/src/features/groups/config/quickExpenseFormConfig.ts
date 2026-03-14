import { z } from 'zod';
import { FormConfig, SelectOption } from '../../../../lib/form/types';

export const quickExpenseSchema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  description: z.string().optional(),
  paidBy: z.string().min(1, 'Please select who paid'),
  splitType: z.enum(['equal', 'you-paid', 'they-paid']),
});

export type QuickExpenseFormData = z.infer<typeof quickExpenseSchema>;

export function getQuickExpenseFormConfig(
  members: Array<{
    id: string;
    userId?: string;
    user?: { firstName: string; lastName: string };
    isExternalContact?: boolean;
    externalName?: string;
  }>,
): FormConfig<QuickExpenseFormData> {
  const memberOptions: SelectOption[] = members.map((member) => ({
    value: member.userId || member.id,
    label: member.isExternalContact
      ? member.externalName || 'External Contact'
      : member.user
        ? `${member.user.firstName} ${member.user.lastName}`
        : 'You',
  }));

  return {
    title: 'Quick Expense',
    sections: [
      {
        fields: [
          {
            name: 'amount',
            label: 'Amount',
            type: 'currency',
            required: true,
            placeholder: '0.00',
            step: 0.01,
          },
        ],
      },
      {
        fields: [
          {
            name: 'description',
            label: 'Description (optional)',
            type: 'text',
            required: false,
            placeholder: 'e.g., Lunch, Coffee, Groceries...',
          },
        ],
      },
      {
        title: 'Who paid?',
        fields: [
          {
            name: 'paidBy',
            label: 'Paid By',
            type: 'select',
            required: true,
            options: memberOptions,
            placeholder: 'Select who paid',
          },
        ],
      },
      {
        title: 'How to split?',
        fields: [
          {
            name: 'splitType',
            label: 'Split Type',
            type: 'radio',
            required: true,
            options: [
              { value: 'equal', label: 'Split Equally' },
              { value: 'you-paid', label: 'You paid for them' },
              { value: 'they-paid', label: 'They paid for you' },
            ],
          },
        ],
      },
    ],
    schema: quickExpenseSchema,
    defaultValues: {
      amount: '',
      description: '',
      paidBy: '',
      splitType: 'equal',
    },
  };
}
