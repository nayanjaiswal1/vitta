/**
 * Centralized Select Options Configuration
 *
 * This file serves as the single source of truth for all hardcoded select dropdown
 * options throughout the application. By centralizing these options, we can:
 *
 * 1. Maintain consistency across the UI
 * 2. Easily update values globally
 * 3. Support internationalization in the future
 * 4. Reduce code duplication in form configs
 */

import { SelectOption } from '@/types/form.types';

/**
 * Transaction Types: expense or income
 */
export const TRANSACTION_TYPE_OPTIONS: SelectOption[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

/**
 * Transaction Source Types: where a transaction originates from
 */
export const TRANSACTION_SOURCE_TYPE_OPTIONS: SelectOption[] = [
  { value: 'manual', label: 'None (Manual Transaction)' },
  { value: 'investment', label: 'Investment' },
  { value: 'shared_expense', label: 'Shared Expense' },
  { value: 'lend_borrow', label: 'Lend/Borrow (Person)' },
  { value: 'group', label: 'Group Expense' },
  { value: 'recurring', label: 'Recurring Transaction' },
];

/**
 * Transaction Scope: visibility/access level for transactions
 */
export const TRANSACTION_SCOPE_OPTIONS: SelectOption[] = [
  { value: 'personal', label: 'Personal (Only me)' },
  { value: 'shared', label: 'Shared (Household)' },
  { value: 'group', label: 'Group Expense' },
  { value: 'family', label: 'Family' },
  { value: 'lend', label: 'Lend (I lent money)' },
  { value: 'borrow', label: 'Borrow (I owe money)' },
];

/**
 * Transaction Status: state of a transaction
 */
export const TRANSACTION_STATUS_OPTIONS: SelectOption[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'settled', label: 'Settled' },
  { value: 'cancelled', label: 'Cancelled' },
];

/**
 * Budget Types: what the budget applies to
 */
export const BUDGET_TYPE_OPTIONS: SelectOption[] = [
  { value: 'overall', label: 'Overall' },
  { value: 'category', label: 'Category' },
  { value: 'tag', label: 'Tag' },
  { value: 'group', label: 'Group' },
];

/**
 * Budget Periods: time frame for a budget
 */
export const BUDGET_PERIOD_OPTIONS: SelectOption[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
];

/**
 * Reminder Frequencies: how often a reminder repeats
 */
export const REMINDER_FREQUENCY_OPTIONS: SelectOption[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

/**
 * Account Types: types of financial accounts
 */
export const ACCOUNT_TYPE_OPTIONS: SelectOption[] = [
  { value: 'bank', label: 'Bank Account' },
  { value: 'wallet', label: 'Digital Wallet' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'investment', label: 'Investment' },
  { value: 'other', label: 'Other' },
];

/**
 * Investment Types: types of investments
 */
export const INVESTMENT_TYPE_OPTIONS: SelectOption[] = [
  { value: 'stocks', label: 'Stocks' },
  { value: 'bonds', label: 'Bonds' },
  { value: 'mutual_funds', label: 'Mutual Funds' },
  { value: 'etf', label: 'ETFs' },
  { value: 'crypto', label: 'Cryptocurrency' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'fixed_deposit', label: 'Fixed Deposit' },
  { value: 'gold', label: 'Gold' },
  { value: 'other', label: 'Other' },
];

/**
 * Email Providers: supported email providers
 */
export const EMAIL_PROVIDER_OPTIONS: SelectOption[] = [
  { value: 'gmail', label: 'Gmail' },
  { value: 'outlook', label: 'Outlook' },
  { value: 'yahoo', label: 'Yahoo' },
];

/**
 * Email Authentication Methods: how to authenticate email
 */
export const EMAIL_AUTH_METHOD_OPTIONS: SelectOption[] = [
  { value: 'oauth', label: 'OAuth (Recommended - Secure)' },
  { value: 'basic', label: 'App Password (Less Secure)' },
];

/**
 * Lend/Borrow Types: type of money transfer
 */
export const LEND_BORROW_TYPE_OPTIONS: SelectOption[] = [
  { value: 'lend', label: 'I Lent Money' },
  { value: 'borrow', label: 'I Borrowed Money' },
];

/**
 * Split Types: how to split expenses in groups
 */
export const SPLIT_TYPE_OPTIONS: SelectOption[] = [
  { value: 'equal', label: 'Split Equally' },
  { value: 'you-paid', label: 'You paid for them' },
  { value: 'they-paid', label: 'They paid for you' },
];

/**
 * Filter Types: transaction type filter options
 */
export const FILTER_TYPE_OPTIONS: SelectOption[] = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
];

/**
 * Helper function to get select options by category name
 * Useful for dynamic form generation and validation
 */
export function getSelectOptionsByCategory(category: string): SelectOption[] {
  const optionMap: Record<string, SelectOption[]> = {
    'transaction-type': TRANSACTION_TYPE_OPTIONS,
    'transaction-source': TRANSACTION_SOURCE_TYPE_OPTIONS,
    'transaction-scope': TRANSACTION_SCOPE_OPTIONS,
    'transaction-status': TRANSACTION_STATUS_OPTIONS,
    'budget-type': BUDGET_TYPE_OPTIONS,
    'budget-period': BUDGET_PERIOD_OPTIONS,
    'reminder-frequency': REMINDER_FREQUENCY_OPTIONS,
    'account-type': ACCOUNT_TYPE_OPTIONS,
    'investment-type': INVESTMENT_TYPE_OPTIONS,
    'email-provider': EMAIL_PROVIDER_OPTIONS,
    'email-auth': EMAIL_AUTH_METHOD_OPTIONS,
    'lend-borrow-type': LEND_BORROW_TYPE_OPTIONS,
    'split-type': SPLIT_TYPE_OPTIONS,
    'filter-type': FILTER_TYPE_OPTIONS,
  };

  return optionMap[category] || [];
}

/**
 * Export all options as a record for batch access
 */
export const SELECT_OPTIONS = {
  transactionType: TRANSACTION_TYPE_OPTIONS,
  transactionSource: TRANSACTION_SOURCE_TYPE_OPTIONS,
  transactionScope: TRANSACTION_SCOPE_OPTIONS,
  transactionStatus: TRANSACTION_STATUS_OPTIONS,
  budgetType: BUDGET_TYPE_OPTIONS,
  budgetPeriod: BUDGET_PERIOD_OPTIONS,
  reminderFrequency: REMINDER_FREQUENCY_OPTIONS,
  accountType: ACCOUNT_TYPE_OPTIONS,
  investmentType: INVESTMENT_TYPE_OPTIONS,
  emailProvider: EMAIL_PROVIDER_OPTIONS,
  emailAuthMethod: EMAIL_AUTH_METHOD_OPTIONS,
  lendBorrowType: LEND_BORROW_TYPE_OPTIONS,
  splitType: SPLIT_TYPE_OPTIONS,
  filterType: FILTER_TYPE_OPTIONS,
};
