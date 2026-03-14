import { z } from 'zod';
import { FilterConfig } from '../../../lib/form/types';
import { FilterFormBuilder } from '../../../lib/form/formBuilder';

export const searchSchema = z.object({
  search: z.string().optional(),
  type: z.string().optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type SearchFormData = z.infer<typeof searchSchema>;

export function getSearchFormConfig(
  accounts?: Array<{ id: string; name: string }>,
  categories?: Array<{ id: string; name: string }>,
): FilterConfig<SearchFormData> {
  return FilterFormBuilder.create(searchSchema)
    .addSearchField('search', 'Search', 'Search transactions...')
    .addSelectField('type', 'Type', [
      { value: 'expense', label: 'Expense' },
      { value: 'income', label: 'Income' },
    ])
    .addSelectField(
      'accountId',
      'Account',
      accounts?.map((a) => ({ value: a.id, label: a.name })) || [],
    )
    .addSelectField(
      'categoryId',
      'Category',
      categories?.map((c) => ({ value: c.id, label: c.name })) || [],
    )
    .addDateRange('startDate', 'endDate')
    .defaultValues({
      search: '',
      type: '',
      accountId: '',
      categoryId: '',
      startDate: '',
      endDate: '',
    })
    .build();
}
