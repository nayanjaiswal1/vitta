import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const filterSchema = z.object({
  type: z.string().optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  tagId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  minAmount: z.string().optional(),
  maxAmount: z.string().optional(),
});

export type FilterFormData = z.infer<typeof filterSchema>;

export const filterConfig: FormConfig<FilterFormData> = {
  sections: [
    {
      title: 'Transaction Filters',
      description: 'Filter transactions by type, account, category, or tag',
      fields: [
        {
          name: 'type',
          label: 'Type',
          type: 'select',
          placeholder: 'All',
          options: [
            { value: '', label: 'All' },
            { value: 'income', label: 'Income' },
            { value: 'expense', label: 'Expense' },
          ],
        },
        {
          name: 'accountId',
          label: 'Account',
          type: 'select',
          placeholder: 'All Accounts',
          options: [],
        },
        {
          name: 'categoryId',
          label: 'Category',
          type: 'select',
          placeholder: 'All Categories',
          options: [],
        },
        {
          name: 'tagId',
          label: 'Tag',
          type: 'select',
          placeholder: 'All Tags',
          options: [],
        },
      ],
      columns: 2,
    },
  ],
  schema: filterSchema,
  defaultValues: {
    type: '',
    accountId: '',
    categoryId: '',
    tagId: '',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: '',
  },
};
