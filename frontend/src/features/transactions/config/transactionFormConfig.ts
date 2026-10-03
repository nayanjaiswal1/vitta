import { z, ZodType, ZodTypeDef } from 'zod';
import { FormConfig } from '@/types/form.types';
import { format } from 'date-fns';
import { TRANSACTION_SCOPE_OPTIONS } from '../../../config/select-options.config';
import { SUPPORTED_CURRENCIES, usePreferencesStore } from '../../../stores/preferencesStore';
import type { TransactionFormData } from '@/types/transaction.types';
import { transactionKind } from '../utils/transactionKind';

const CURRENCY_OPTIONS = Object.values(SUPPORTED_CURRENCIES).map((c) => ({
  value: c.code,
  label: `${c.symbol} ${c.code} — ${c.name}`,
}));

export const transactionSchema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer', 'refund', 'settlement'], {
      required_error: 'Transaction type is required',
    }),
    transferToAccountId: z.string().optional(),
    refundOfTransactionId: z.string().optional(),
    amount: z
      .number({
        required_error: 'Amount is required',
        invalid_type_error: 'Amount must be a number',
      })
      .positive('Amount must be positive')
      .optional(),
    description: z.string().min(1, 'Description is required').max(200),
    merchantName: z.string().max(255).optional(),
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
  })
  .refine((v) => v.type !== 'transfer' || !!v.transferToAccountId, {
    message: 'Choose the account the money goes to',
    path: ['transferToAccountId'],
  })
  .refine((v) => v.type !== 'transfer' || v.transferToAccountId !== v.accountId, {
    message: 'A transfer must go to a different account',
    path: ['transferToAccountId'],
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
      // Amount/Account/Description/Category are hand-rendered as icon-square pickers in
      // TransactionModal's TransactionQuickFields (Splitwise-style compact layout) when not
      // in multi-item mode. Multi-item mode keeps the original bordered fields here since a
      // per-line-item form doesn't fit that compact layout.
      ...(isMultiItem
        ? ([
            {
              fields: [
                {
                  name: 'currency' as const,
                  label: 'Currency',
                  type: 'select' as const,
                  options: CURRENCY_OPTIONS,
                  grid: { colSpan: 2 },
                },
                {
                  name: 'accountId',
                  label: 'Account',
                  type: 'select',
                  required: true,
                  options: Array.isArray(accounts)
                    ? accounts.map((a) => ({ value: a.id, label: a.name }))
                    : [],
                  grid: { colSpan: 1 },
                },
              ],
              // Date moves to the footer row (next to Cancel/Add) — see TransactionModal.tsx.
              columns: 3,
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
                {
                  name: 'merchantName',
                  label: 'Merchant',
                  type: 'text',
                  placeholder: 'Who you paid — filled in for known brands',
                  description: 'Leave blank to detect it from the description (Swiggy, Amazon…)',
                },
              ],
              columns: 2,
            },
          ] as FormConfig<TransactionFormData>['sections'])
        : []),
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
      // The form edits a positive amount; a refund's sign lives in its type.
      type: transaction ? transactionKind(transaction) : 'expense',
      amount: Math.abs(Number(transaction?.amount)) || 0,
      transferToAccountId: transaction?.transferToAccountId || '',
      refundOfTransactionId: transaction?.refundOf?.id || '',
      description: transaction?.description || '',
      merchantName: transaction?.merchantName || '',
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
