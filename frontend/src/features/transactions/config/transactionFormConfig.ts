import { z } from 'zod';
import { FormConfig } from '../../../lib/form/types';
import { format } from 'date-fns';

export const transactionSchema = z.object({
  type: z.enum(['expense', 'income'], {
    required_error: 'Transaction type is required',
  }),
  amount: z
    .number({
      required_error: 'Amount is required',
      invalid_type_error: 'Amount must be a number',
    })
    .positive('Amount must be positive')
    .optional(),
  description: z.string().min(1, 'Description is required').max(200),
  date: z.string().min(1, 'Date is required'),
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  notes: z.string().optional(),
  sourceType: z
    .enum(['manual', 'investment', 'shared_expense', 'lend_borrow', 'group', 'recurring'])
    .optional(),
  sourceId: z.string().optional().nullable(),
  scope: z
    .enum(['personal', 'shared', 'group', 'family', 'lend', 'borrow'])
    .optional()
    .default('personal'),
  status: z.enum(['pending', 'confirmed', 'settled', 'cancelled']).optional(),
});

export type TransactionFormData = z.infer<typeof transactionSchema>;

export function getTransactionFormConfig(
  transaction?: any,
  accounts?: any[],
  categories?: any[],
  tags?: any[],
  onCreateCategory?: (name: string) => Promise<string>,
  onCreateTag?: (name: string) => Promise<string>,
  isMultiItem?: boolean,
  investments?: any[],
  lendBorrowRecords?: any[],
  groups?: any[],
  sharedExpenses?: any[],
): FormConfig<TransactionFormData> {
  return {
    title: transaction ? 'Edit Transaction' : 'Add Transaction',
    description: 'Track your income and expenses',
    sections: [
      {
        title: 'Transaction Details',
        fields: [
          {
            name: 'type',
            label: 'Type',
            type: 'radio',
            required: true,
            options: [
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ],
          },
        ],
      },
      {
        fields: [
          ...(!isMultiItem
            ? [
                {
                  name: 'amount',
                  label: 'Amount',
                  type: 'currency',
                  required: true,
                  step: 0.01,
                  placeholder: '0.00',
                },
              ]
            : []),
          {
            name: 'date',
            label: 'Date',
            type: 'date',
            required: true,
          },
        ],
        columns: isMultiItem ? 1 : 2,
      },
      {
        fields: [
          {
            name: 'description',
            label: 'Description',
            type: 'text',
            required: true,
            placeholder: 'What was this transaction for?',
          },
        ],
      },
      {
        fields: [
          {
            name: 'accountId',
            label: 'Account',
            type: 'select',
            required: true,
            options: Array.isArray(accounts)
              ? accounts.map((a) => ({ value: a.id, label: a.name }))
              : [],
          },
          ...(!isMultiItem
            ? [
                {
                  name: 'categoryId',
                  label: 'Category',
                  type: 'searchable-select',
                  required: true,
                  placeholder: 'Search or create category...',
                  options: Array.isArray(categories)
                    ? categories.map((c: any) => ({ value: c.id, label: c.name, color: c.color }))
                    : [],
                  onCreateNew: onCreateCategory,
                },
              ]
            : []),
        ],
        columns: isMultiItem ? 1 : 2,
      },
      {
        fields: [
          {
            name: 'tagIds',
            label: 'Tags',
            type: 'creatable-multiselect',
            description: 'Search, select or create tags (optional)',
            placeholder: 'Search or create tags...',
            options: Array.isArray(tags)
              ? tags.map((t) => ({
                  value: t.id,
                  label: t.name,
                  color: t.color,
                }))
              : [],
            onCreateNew: onCreateTag,
          },
        ],
      },
      {
        title: 'Link to Source (Optional)',
        description:
          'Link this transaction to an investment, group expense, person, or recurring transaction',
        fields: [
          {
            name: 'sourceType',
            label: 'Source Type',
            type: 'select',
            placeholder: 'Select source type...',
            options: [
              { value: 'manual', label: 'None (Manual Transaction)' },
              { value: 'investment', label: 'Investment' },
              { value: 'shared_expense', label: 'Shared Expense' },
              { value: 'lend_borrow', label: 'Lend/Borrow (Person)' },
              { value: 'group', label: 'Group Expense' },
              { value: 'recurring', label: 'Recurring Transaction' },
            ],
          },
          {
            name: 'scope',
            label: 'Transaction Scope',
            type: 'select',
            description: 'Who can see this transaction',
            options: [
              { value: 'personal', label: 'Personal (Only me)' },
              { value: 'shared', label: 'Shared (Household)' },
              { value: 'group', label: 'Group Expense' },
              { value: 'family', label: 'Family' },
              { value: 'lend', label: 'Lend (I lent money)' },
              { value: 'borrow', label: 'Borrow (I owe money)' },
            ],
          },
        ],
      },
      {
        fields: [
          {
            name: 'notes',
            label: 'Notes',
            type: 'textarea',
            placeholder: 'Add any additional notes...',
            rows: 3,
          },
        ],
      },
    ],
    schema: transactionSchema,
    defaultValues: {
      type: transaction?.type || 'expense',
      amount: transaction?.amount || 0,
      description: transaction?.description || '',
      date: transaction?.date
        ? format(new Date(transaction.date), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd'),
      accountId: transaction?.accountId || '',
      categoryId: transaction?.categoryId || '',
      tagIds: Array.isArray(transaction?.tags) ? transaction.tags.map((t: any) => t.id) : [],
      notes: transaction?.notes || '',
      sourceType: transaction?.sourceType || 'manual',
      sourceId: transaction?.sourceId || null,
      scope: transaction?.scope || 'personal',
      status: transaction?.status || 'confirmed',
    },
  };
}
