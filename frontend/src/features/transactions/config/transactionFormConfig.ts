import { z, ZodType, ZodTypeDef } from 'zod';
import { FormConfig, FieldConfig } from '@/types/form.types';
import { format } from 'date-fns';
import { TRANSACTION_SCOPE_OPTIONS } from '../../../config/select-options.config';
import { SUPPORTED_CURRENCIES, usePreferencesStore } from '../../../stores/preferencesStore';
import type { TransactionFormData } from '@/types/transaction.types';

const CURRENCY_OPTIONS = Object.values(SUPPORTED_CURRENCIES).map((c) => ({
  value: c.code,
  label: `${c.symbol} ${c.code} — ${c.name}`,
}));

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
  currency: z.string().length(3).optional(),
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

// Note: TransactionFormData is defined in @/types/transaction.types
// and should match z.infer<typeof transactionSchema>
export type { TransactionFormData } from '@/types/transaction.types';

export function getTransactionFormConfig(
  transaction?: any,
  accounts?: any[],
  categories?: any[],
  tags?: any[],
  onCreateCategory?: (name: string) => Promise<string>,
  onCreateTag?: (name: string) => Promise<string>,
  isMultiItem?: boolean,
  showAdvanced?: boolean,
  defaultAccountId?: string,
): FormConfig<TransactionFormData> {
  return {
    title: transaction ? 'Edit Transaction' : 'Add Transaction',
    description: 'Track your income and expenses',
    sections: [
      {
        fields: [
          ...(!isMultiItem
            ? ([
                {
                  name: 'amount',
                  label: 'Amount',
                  type: 'currency',
                  required: true,
                  step: 0.01,
                  min: 0.01,
                  placeholder: '0.00',
                  props: {
                    sign: { field: 'type', positiveValue: 'income', negativeValue: 'expense' },
                    currencySelect: { field: 'currency', options: CURRENCY_OPTIONS },
                  },
                },
              ] as FieldConfig<TransactionFormData>[])
            : ([
                {
                  name: 'currency' as const,
                  label: 'Currency',
                  type: 'select' as const,
                  options: CURRENCY_OPTIONS,
                },
              ] as FieldConfig<TransactionFormData>[])),
        ],
        // Date moves to the footer row (next to Cancel/Add) — see TransactionModal.tsx.
        columns: 1,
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
            ? ([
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
              ] as FieldConfig<TransactionFormData>[])
            : []),
        ],
        columns: isMultiItem ? 1 : 2,
      },
      ...(showAdvanced
        ? ([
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
                  // Rendered by SourceLinkSelector (via renderFieldExtra) as a segmented
                  // tab control instead of a dropdown — see SourceLinkSelector.tsx
                  name: 'sourceType',
                  label: 'Source Type',
                  type: 'custom',
                },
                {
                  name: 'scope',
                  label: 'Transaction Scope',
                  type: 'select',
                  description: 'Who can see this transaction',
                  options: TRANSACTION_SCOPE_OPTIONS,
                  // Only relevant once the transaction is linked to something other than a plain manual entry
                  condition: (values: Partial<TransactionFormData>) =>
                    !!values.sourceType && values.sourceType !== 'manual',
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
          ] as FormConfig<TransactionFormData>['sections'])
        : []),
    ],
    schema: transactionSchema as unknown as ZodType<
      TransactionFormData,
      ZodTypeDef,
      TransactionFormData
    >,
    defaultValues: {
      type: transaction?.type || 'expense',
      amount: transaction?.amount || 0,
      description: transaction?.description || '',
      date: transaction?.date
        ? format(new Date(transaction.date), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd'),
      accountId: transaction?.accountId || defaultAccountId || '',
      categoryId: transaction?.categoryId || '',
      currency:
        transaction?.currency ||
        accounts?.find((a) => a.id === (transaction?.accountId || defaultAccountId))?.currency ||
        usePreferencesStore.getState().preferences.currency,
      tagIds: Array.isArray(transaction?.tags) ? transaction.tags.map((t: any) => t.id) : [],
      notes: transaction?.notes || '',
      sourceType: transaction?.sourceType || 'manual',
      sourceId: transaction?.sourceId || null,
      scope: transaction?.scope || 'personal',
      status: transaction?.status || 'confirmed',
    },
  };
}
