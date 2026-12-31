import { z } from 'zod';
import { FormConfig } from '@/types/form.types';
import { format } from 'date-fns';
import type { Account } from '@/types/entities';
import type { Investment } from '@/types';
import { isInvestmentAccount } from '@/features/accounts/config/account-type-config';
import { INVESTMENT_TYPE_OPTIONS } from '../../../config/select-options.config';

export const investmentSchema = z.object({
  name: z.string().min(1, 'Investment name is required').max(120),
  accountId: z.string().min(1, 'Account is required'),
  instrument: z.string().min(1, 'Type is required'),
  symbol: z.string().max(32).optional(),
  investedAmount: z.number().positive('Invested amount must be greater than 0'),
  currentValue: z.number().positive('Current value must be greater than 0'),
  // A number input hands back text, and '' when left blank.
  quantity: z.preprocess(
    (v) => (v === '' || v == null ? undefined : Number(v)),
    z.number().positive('Quantity must be greater than 0').optional(),
  ) as unknown as z.ZodType<number | undefined, number | undefined>,
  purchaseDate: z.string().min(1, 'Purchase date is required'),
  notes: z.string().optional(),
});

export type InvestmentFormData = z.infer<typeof investmentSchema>;

export function getInvestmentFormConfig(
  accounts: Account[],
  investment?: Investment,
): FormConfig<InvestmentFormData> {
  return {
    sections: [
      {
        fields: [
          {
            name: 'name',
            label: 'Investment Name',
            type: 'text',
            required: true,
            placeholder: 'e.g., Apple Inc.',
          },
          {
            name: 'instrument',
            label: 'Type',
            type: 'select',
            required: true,
            options: INVESTMENT_TYPE_OPTIONS,
          },
        ],
        columns: 2,
      },
      {
        fields: [
          {
            name: 'accountId',
            label: 'Account',
            type: 'select',
            required: true,
            options: accounts.map((a) => ({ value: a.id, label: a.name })),
            description: 'Where this investment is held',
          },
        ],
      },
      {
        fields: [
          {
            name: 'symbol',
            label: 'Symbol/Ticker',
            type: 'text',
            placeholder: 'e.g., AAPL',
            description: 'Optional: Stock ticker symbol',
          },
          {
            name: 'purchaseDate',
            label: 'Purchase Date',
            type: 'date',
            required: true,
          },
        ],
        columns: 2,
      },
      {
        fields: [
          {
            name: 'investedAmount',
            label: 'Invested Amount',
            type: 'currency',
            required: true,
            placeholder: '0.00',
          },
          {
            name: 'currentValue',
            label: 'Current Value',
            type: 'currency',
            required: true,
            placeholder: '0.00',
          },
          {
            name: 'quantity',
            label: 'Quantity',
            type: 'number',
            step: 'any',
            placeholder: 'e.g., 100',
            description: 'Optional: Number of shares/units',
          },
        ],
        columns: 3,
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
    schema: investmentSchema,
    defaultValues: {
      name: investment?.name || '',
      accountId:
        investment?.accountId ?? accounts.find((a) => isInvestmentAccount(a.type))?.id ?? '',
      instrument: investment?.instrument || 'stock',
      symbol: investment?.symbol || '',
      investedAmount: investment?.investedAmount || 0,
      currentValue: investment?.currentValue || 0,
      quantity: Number(investment?.quantity) || undefined,
      purchaseDate: investment?.purchaseDate
        ? format(new Date(investment.purchaseDate), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd'),
      notes: investment?.notes || '',
    },
  };
}
