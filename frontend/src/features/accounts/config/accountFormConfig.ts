import { z } from 'zod';
import { FormConfig } from '@/types/form.types';
import { usePreferencesStore } from '../../../stores/preferencesStore';
import { ACCOUNT_TYPE_OPTIONS } from '../../../config/select-options.config';
import { isCashAccount } from './account-type-config';

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'US Dollar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'GBP', label: 'British Pound (GBP)' },
  { value: 'JPY', label: 'Japanese Yen (JPY)' },
  { value: 'CAD', label: 'Canadian Dollar (CAD)' },
  { value: 'AUD', label: 'Australian Dollar (AUD)' },
  { value: 'INR', label: 'Indian Rupee (INR)' },
];

export const accountSchema = z.object({
  name: z
    .string()
    .min(1, 'Account name is required')
    .max(100, 'Name must be less than 100 characters'),
  type: z.enum(['bank', 'wallet', 'cash', 'card', 'investment', 'other'], {
    error: 'Account type is required',
  }),
  balance: z.number({
    error: (issue) =>
      issue.input === undefined ? 'Initial balance is required' : 'Balance must be a number',
  }),
  currency: z.string().min(3).max(3).optional(),
  description: z.string().optional(),
  institution: z.string().max(100, 'Institution name must be less than 100 characters').optional(),
  accountNumber: z.string().max(4, 'Only the last 4 digits are stored').optional(),
  ifscCode: z.string().max(64).optional(),
  statementPassword: z.string().max(200).optional(),
});

export type AccountFormData = z.infer<typeof accountSchema>;

export function getAccountFormConfig(account?: any): FormConfig<AccountFormData> {
  // Get user's currency preference
  const userCurrency = usePreferencesStore.getState().preferences.currency;

  // If the account already has any of the "advanced" fields set, start expanded
  // so the user immediately sees their existing data instead of having to click through.
  // Cash accounts never show the bank/statement fields (see field conditions below), so
  // only a non-default currency should force those accounts open.
  const hasAdvancedData = isCashAccount(account?.type)
    ? !!(account?.currency && account.currency !== userCurrency)
    : !!(
        account?.bankName ||
        account?.accountNumberLast4 ||
        account?.ifscCode ||
        account?.statementPassword ||
        (account?.currency && account.currency !== userCurrency)
      );

  return {
    title: account ? 'Edit Account' : 'Add Account',
    description: 'Manage your financial accounts',
    sections: [
      {
        fields: [
          {
            name: 'name',
            label: 'Account Name',
            type: 'text',
            placeholder: 'e.g., Main Checking Account',
            required: true,
            description: 'Give your account a descriptive name',
          },
          {
            name: 'type',
            label: 'Account Type',
            type: 'select',
            required: true,
            options: ACCOUNT_TYPE_OPTIONS,
          },
        ],
        columns: 2,
      },
      {
        fields: [
          {
            name: 'balance',
            label: account ? 'Balance' : 'Initial Balance',
            type: 'currency',
            required: true,
            step: 0.01,
            description: 'Current balance of this account',
          },
        ],
        columns: 1,
      },
      {
        fields: [
          {
            name: 'description',
            label: 'Description',
            type: 'textarea',
            placeholder: 'Add any additional details about this account...',
            rows: 3,
          },
        ],
      },
      {
        collapsible: true,
        defaultExpanded: hasAdvancedData,
        expandLabel: 'Show more fields',
        collapseLabel: 'Hide extra fields',
        fields: [
          {
            name: 'currency',
            label: 'Currency',
            type: 'select',
            options: CURRENCY_OPTIONS,
            description: 'Defaults to your account preference if left unset',
          },
          {
            name: 'institution',
            label: 'Bank / Institution',
            type: 'text',
            placeholder: 'e.g., Chase, HDFC Bank',
            // Cash has no bank statement to match against — hide the statement-related fields.
            condition: (values) => !isCashAccount(values.type),
          },
          {
            name: 'accountNumber',
            label: 'Account Number (last 4 digits)',
            type: 'text',
            placeholder: '1234',
            condition: (values) => !isCashAccount(values.type),
          },
          {
            name: 'ifscCode',
            label: 'IFSC Code',
            type: 'text',
            placeholder: 'e.g., HDFC0001234',
            description: 'Used to auto-match imported statements and emails',
            condition: (values) => !isCashAccount(values.type),
          },
          {
            name: 'statementPassword',
            label: 'Statement Password',
            type: 'password',
            placeholder: 'Password for password-protected bank statement PDFs',
            grid: { colSpan: 2 },
            condition: (values) => !isCashAccount(values.type),
          },
        ],
        columns: 2,
      },
    ],
    schema: accountSchema,
    defaultValues: {
      name: account?.name || '',
      type: (account?.type as any) || 'bank',
      balance: account?.balance || 0,
      currency: account?.currency || userCurrency, // Use user preference
      description: account?.description || '',
      institution: account?.bankName || '',
      accountNumber: account?.accountNumberLast4 || '',
      ifscCode: account?.ifscCode || '',
      statementPassword: account?.statementPassword || '',
    },
  };
}
