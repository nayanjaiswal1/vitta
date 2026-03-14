import { z } from 'zod';
import { FormConfig } from '../../../lib/form/types';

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

export function getFilterFormConfig(
  accounts?: Array<{ id: string; name: string }>,
  categories?: Array<{ id: string; name: string }>,
  tags?: Array<{ id: string; name: string }>,
): FormConfig<FilterFormData> {
  return {
    title: 'Filter Transactions',
    description: 'Apply filters to find specific transactions',
    sections: [
      {
        title: 'Date Range',
        fields: [
          {
            name: 'startDate',
            label: 'Start Date',
            type: 'date',
            required: false,
          },
          {
            name: 'endDate',
            label: 'End Date',
            type: 'date',
            required: false,
          },
        ],
        columns: 2,
      },
      {
        title: 'Categories',
        fields: [
          {
            name: 'type',
            label: 'Type',
            type: 'select',
            required: false,
            placeholder: 'All',
            options: [
              { value: 'income', label: 'Income' },
              { value: 'expense', label: 'Expense' },
            ],
          },
          {
            name: 'accountId',
            label: 'Account',
            type: 'select',
            required: false,
            placeholder: 'All Accounts',
            options:
              accounts?.map((account) => ({
                value: account.id,
                label: account.name,
              })) || [],
          },
          {
            name: 'categoryId',
            label: 'Category',
            type: 'select',
            required: false,
            placeholder: 'All Categories',
            options:
              categories?.map((category) => ({
                value: category.id,
                label: category.name,
              })) || [],
          },
          {
            name: 'tagId',
            label: 'Tag',
            type: 'select',
            required: false,
            placeholder: 'All Tags',
            options:
              tags?.map((tag) => ({
                value: tag.id,
                label: tag.name,
              })) || [],
          },
        ],
        columns: 2,
      },
      {
        title: 'Amount Range',
        fields: [
          {
            name: 'minAmount',
            label: 'Min Amount',
            type: 'number',
            required: false,
            placeholder: '0.00',
          },
          {
            name: 'maxAmount',
            label: 'Max Amount',
            type: 'number',
            required: false,
            placeholder: '0.00',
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
}
