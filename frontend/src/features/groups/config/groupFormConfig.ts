import { z } from 'zod';
import { FormConfig } from '@/types/form.types';
import { usePreferencesStore } from '../../../stores/preferencesStore';

export const GROUP_TYPE = { GROUP: 'group', ONE_TO_ONE: 'one_to_one' } as const;

export const groupSchema = z
  .object({
    type: z.enum([GROUP_TYPE.GROUP, GROUP_TYPE.ONE_TO_ONE]).optional(),
    name: z.string().max(200).optional(),
    description: z.string().optional(),
    contactName: z.string().max(200).optional(),
    contactEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
    currency: z.string().length(3, 'Currency must be 3 characters').optional(),
  })
  .superRefine((data, ctx) => {
    const isPerson = data.type === GROUP_TYPE.ONE_TO_ONE;
    const field = isPerson ? 'contactName' : 'name';
    if (!data[field]?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message: isPerson ? 'Their name is required' : 'Group name is required',
      });
    }
  });

export type GroupFormData = z.infer<typeof groupSchema>;

const isPerson = (values: Partial<GroupFormData>) => values.type === GROUP_TYPE.ONE_TO_ONE;

export function getGroupFormConfig(group?: any): FormConfig<GroupFormData> {
  const userCurrency = usePreferencesStore.getState().preferences.currency;
  const editingPerson = group?.type === GROUP_TYPE.ONE_TO_ONE;

  return {
    title: group ? (editingPerson ? 'Edit Person' : 'Edit Group') : 'Add person or group',
    description: group ? undefined : 'Track money with one person, or split expenses with a group',
    sections: [
      {
        // Type is fixed once created (a 1-1 ledger can't become a group).
        condition: () => !group,
        fields: [
          {
            name: 'type',
            label: 'Who is this with?',
            type: 'radio',
            options: [
              { value: GROUP_TYPE.ONE_TO_ONE, label: 'One person' },
              { value: GROUP_TYPE.GROUP, label: 'A group' },
            ],
          },
        ],
      },
      {
        condition: (values) => !isPerson(values),
        fields: [
          {
            name: 'name',
            label: editingPerson ? 'Name' : 'Group name',
            type: 'text',
            required: true,
            placeholder: editingPerson ? 'e.g., Rahul Sharma' : 'e.g., Roommates, Goa Trip',
          },
          {
            condition: () => !editingPerson,
            name: 'description',
            label: 'Description',
            type: 'textarea',
            placeholder: 'What is this group for?',
            rows: 3,
            description: 'Optional',
          },
        ],
      },
      {
        condition: isPerson,
        fields: [
          {
            name: 'contactName',
            label: 'Their name',
            type: 'text',
            required: true,
            placeholder: 'e.g., Rahul Sharma',
          },
          {
            name: 'contactEmail',
            label: 'Their email',
            type: 'email',
            placeholder: 'rahul@example.com',
            description: "Optional — they don't need an account",
          },
        ],
      },
    ],
    schema: groupSchema,
    defaultValues: {
      type: group ? undefined : GROUP_TYPE.ONE_TO_ONE,
      name: group?.name || '',
      description: group?.description || '',
      contactName: '',
      contactEmail: '',
      currency: group?.currency || userCurrency,
    },
  };
}
