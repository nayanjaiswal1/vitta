import { z } from 'zod';
import { FormConfig } from '../../../lib/form/types';
import { format } from 'date-fns';

// New schema with selectedPerson for user search
export const lendBorrowSchemaV2 = z.object({
  type: z.enum(['lend', 'borrow'], {
    required_error: 'Type is required',
  }),
  selectedPerson: z.any().refine((val) => val !== null && val !== undefined, {
    message: 'Please select a person',
  }),
  amount: z.number().positive('Amount must be greater than 0'),
  date: z.string().min(1, 'Date is required'),
  dueDate: z.string().optional().or(z.literal('')),
  description: z.string().optional(),
});

export type LendBorrowFormDataV2 = z.infer<typeof lendBorrowSchemaV2>;

export function getLendBorrowFormConfigV2(record?: any): FormConfig<LendBorrowFormDataV2> {
  return {
    title: record ? 'Edit Record' : 'Add Lend/Borrow Record',
    description: 'Track money you lent or borrowed',
    sections: [
      {
        fields: [
          {
            name: 'type',
            label: 'Type',
            type: 'radio',
            required: true,
            options: [
              { value: 'lend', label: 'I Lent Money' },
              { value: 'borrow', label: 'I Borrowed Money' },
            ],
          },
        ],
      },
      {
        fields: [
          {
            name: 'selectedPerson',
            label: 'Person',
            type: 'custom',
            required: true,
            component: 'UserSearchDropdown', // Will be resolved dynamically
            props: {
              placeholder: 'Search by name, email, or phone...',
              context: 'lend-borrow',
            },
          },
        ],
      },
      {
        fields: [
          {
            name: 'amount',
            label: 'Amount',
            type: 'currency',
            required: true,
            placeholder: '0.00',
          },
          {
            name: 'date',
            label: 'Date',
            type: 'date',
            required: true,
          },
        ],
        columns: 2,
      },
      {
        fields: [
          {
            name: 'dueDate',
            label: 'Due Date (Optional)',
            type: 'date',
            required: false,
          },
          {
            name: 'description',
            label: 'Description (Optional)',
            type: 'textarea',
            required: false,
            placeholder: 'Add notes about this transaction...',
          },
        ],
      },
    ],
    schema: lendBorrowSchemaV2,
    defaultValues: {
      type: record?.type || 'lend',
      selectedPerson: record?.linkedUser
        ? {
            status: 'EXISTING_FRIEND',
            user: {
              id: record.linkedUser.id,
              firstName: record.linkedUser.firstName,
              lastName: record.linkedUser.lastName,
              email: record.linkedUser.email,
              photo: record.linkedUser.photo,
              isVerified: record.linkedUser.emailVerified,
            },
            canAddDirectly: true,
          }
        : null,
      amount: record?.amount || 0,
      date: record?.date
        ? format(new Date(record.date), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd'),
      dueDate: record?.dueDate ? format(new Date(record.dueDate), 'yyyy-MM-dd') : '',
      description: record?.description || '',
    },
  };
}

// Export alias for backward compatibility
export const getLendBorrowFormConfig = getLendBorrowFormConfigV2;

/**
 * Transform form data to API format
 */
export function transformLendBorrowFormData(data: LendBorrowFormDataV2) {
  const selectedPerson = data.selectedPerson;

  // Determine if linked user or placeholder
  const isLinkedUser =
    selectedPerson.status === 'EXISTING_FRIEND' ||
    selectedPerson.status === 'USER_EXISTS_NOT_FRIEND';
  const isPlaceholder = selectedPerson.status === 'USER_NOT_FOUND_INVITED';

  return {
    type: data.type,
    linkedUserId: isLinkedUser ? selectedPerson.user?.id : undefined,
    personName: selectedPerson.user
      ? `${selectedPerson.user.firstName} ${selectedPerson.user.lastName}`
      : selectedPerson.user?.email || '',
    personEmail: selectedPerson.user?.email,
    isPlaceholder,
    sendInvitation: isPlaceholder,
    amount: data.amount,
    date: data.date,
    dueDate: data.dueDate || undefined,
    description: data.description || undefined,
  };
}
