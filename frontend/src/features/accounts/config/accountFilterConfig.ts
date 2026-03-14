import { z } from 'zod';
import { FilterConfig } from '../../../../lib/form/types';
import { FilterFormBuilder } from '../../../../lib/form/formBuilder';

export const accountFilterSchema = z.object({
  search: z.string().optional(),
  type: z.string().optional(),
  reconciliationStatus: z.string().optional(),
  minBalance: z.string().optional(),
  maxBalance: z.string().optional(),
});

export type AccountFilterFormData = z.infer<typeof accountFilterSchema>;

export function getAccountFilterConfig(): FilterConfig<AccountFilterFormData> {
  return FilterFormBuilder.create(accountFilterSchema)
    .addSearchField('search', 'Search', 'Search accounts...')
    .addSelectField('type', 'Type', [
      { value: 'checking', label: 'Checking' },
      { value: 'savings', label: 'Savings' },
      { value: 'credit', label: 'Credit Card' },
      { value: 'cash', label: 'Cash' },
      { value: 'investment', label: 'Investment' },
    ])
    .addSelectField('reconciliationStatus', 'Status', [
      { value: 'reconciled', label: 'Reconciled' },
      { value: 'pending', label: 'Pending' },
      { value: 'flagged', label: 'Flagged' },
    ])
    .addNumberRange('minBalance', 'maxBalance', 'Balance')
    .defaultValues({
      search: '',
      type: '',
      reconciliationStatus: '',
      minBalance: '',
      maxBalance: '',
    })
    .build();
}
