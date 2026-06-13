import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const extractedDataSchema = z.object({
  merchantName: z.string().optional(),
  amount: z.number().optional(),
  date: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  accountId: z.string().optional(),
});

export type ExtractedDataFormData = z.infer<typeof extractedDataSchema>;

export const extractedDataConfig: FormConfig<ExtractedDataFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'merchantName',
          label: 'Merchant',
          type: 'text',
          placeholder: 'Merchant name',
        },
        {
          name: 'amount',
          label: 'Amount',
          type: 'number',
          step: 0.01,
        },
        {
          name: 'date',
          label: 'Date',
          type: 'date',
        },
        {
          name: 'category',
          label: 'Category',
          type: 'text',
          placeholder: 'Category',
        },
        {
          name: 'description',
          label: 'Description',
          type: 'textarea',
          placeholder: 'Transaction description',
          rows: 2,
        },
        {
          name: 'accountId',
          label: 'Account',
          type: 'select',
          placeholder: 'Select account',
          options: [],
        },
      ],
    },
  ],
  schema: extractedDataSchema,
  defaultValues: {
    merchantName: '',
    amount: undefined,
    date: '',
    category: '',
    description: '',
    accountId: '',
  },
};
