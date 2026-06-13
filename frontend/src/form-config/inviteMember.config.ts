import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const inviteMemberSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export type InviteMemberFormData = z.infer<typeof inviteMemberSchema>;

export const inviteMemberConfig: FormConfig<InviteMemberFormData> = {
  sections: [
    {
      fields: [
        {
          name: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'Enter email address',
          required: true,
        },
      ],
    },
  ],
  schema: inviteMemberSchema,
  defaultValues: {
    email: '',
  },
};
