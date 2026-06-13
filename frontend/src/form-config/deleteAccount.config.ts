import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required'),
  confirmText: z.string().min(1, 'Please type DELETE to confirm'),
});

export type DeleteAccountFormData = z.infer<typeof deleteAccountSchema>;

export const deleteAccountConfig: FormConfig<DeleteAccountFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'password',
          label: 'Password',
          type: 'password',
          placeholder: 'Enter your password',
          required: true,
        },
        {
          name: 'confirmText',
          label: 'Type DELETE to confirm',
          type: 'text',
          placeholder: 'DELETE',
          required: true,
        },
      ],
    },
  ],
  schema: deleteAccountSchema,
  defaultValues: {
    password: '',
    confirmText: '',
  },
};
