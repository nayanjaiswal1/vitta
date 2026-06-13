import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

const CURRENCIES = [
  { value: 'USD', label: 'US Dollar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'GBP', label: 'British Pound (GBP)' },
  { value: 'JPY', label: 'Japanese Yen (JPY)' },
  { value: 'CAD', label: 'Canadian Dollar (CAD)' },
  { value: 'AUD', label: 'Australian Dollar (AUD)' },
  { value: 'INR', label: 'Indian Rupee (INR)' },
];

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
];

export const createHouseholdSchema = z.object({
  name: z.string().min(1, 'Household name is required'),
  description: z.string().optional(),
  currency: z.string(),
  timezone: z.string(),
  maxMembers: z.number().min(2).max(50),
});

export type CreateHouseholdFormData = z.infer<typeof createHouseholdSchema>;

export const createHouseholdConfig: FormConfig<CreateHouseholdFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'name',
          label: 'Household Name',
          type: 'text',
          placeholder: 'Smith Family',
          required: true,
        },
        {
          name: 'description',
          label: 'Description',
          type: 'textarea',
          placeholder: 'Our family household budget',
        },
        {
          name: 'currency',
          label: 'Currency',
          type: 'select',
          options: CURRENCIES,
        },
        {
          name: 'timezone',
          label: 'Timezone',
          type: 'select',
          options: TIMEZONES,
        },
        {
          name: 'maxMembers',
          label: 'Max Members',
          type: 'number',
          min: 2,
          max: 50,
        },
      ],
    },
  ],
  schema: createHouseholdSchema,
  defaultValues: {
    name: '',
    description: '',
    currency: 'USD',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    maxMembers: 10,
  },
};
