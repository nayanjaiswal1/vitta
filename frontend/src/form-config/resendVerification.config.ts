import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const resendVerificationSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export type ResendVerificationFormData = z.infer<typeof resendVerificationSchema>;

export const resendVerificationConfig: FormConfig<ResendVerificationFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'you@example.com',
          required: true,
        },
      ],
    },
  ],
  schema: resendVerificationSchema,
  defaultValues: {
    email: '',
  },
};
