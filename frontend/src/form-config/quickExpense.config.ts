import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const quickExpenseSchema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  description: z.string().optional(),
  paidBy: z.string().min(1, 'Please select who paid'),
  splitType: z.enum(['equal', 'you-paid', 'they-paid']),
});

export type QuickExpenseFormData = z.infer<typeof quickExpenseSchema>;

export const quickExpenseConfig: FormConfig<QuickExpenseFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'amount',
          label: 'Amount',
          type: 'currency',
          placeholder: '0.00',
          required: true,
        },
        {
          name: 'description',
          label: 'Description (optional)',
          type: 'text',
          placeholder: 'e.g., Lunch, Coffee, Groceries...',
        },
      ],
    },
    {
      title: 'Who paid?',
      fields: [
        {
          name: 'paidBy',
          label: 'Paid by',
          type: 'select',
          placeholder: 'Select who paid',
          required: true,
          options: [],
        },
      ],
    },
    {
      title: 'How to split?',
      fields: [
        {
          name: 'splitType',
          label: 'Split method',
          type: 'select',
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
