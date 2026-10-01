/**
 * Account type configuration
 * Single source of truth for account type icons, colors, and labels
 */

import {
  Landmark,
  Wallet,
  CreditCard,
  Banknote,
  TrendingUp,
  DollarSign,
  Building2,
} from 'lucide-react';
import { AccountType } from '@/types/entities';
import { AccountTypeConfig } from '../types';

/**
 * Runtime enum mirroring the `AccountType` string-literal union from
 * shared/types/entities.ts. That union has no runtime representation, so every
 * account-type string comparison in this feature goes through this enum
 * instead of repeating raw string literals.
 */
export enum AccountTypeCode {
  BANK = 'bank',
  WALLET = 'wallet',
  CASH = 'cash',
  CARD = 'card',
  INVESTMENT = 'investment',
  LOAN = 'loan',
  OTHER = 'other',
  CHECKING = 'checking',
  SAVINGS = 'savings',
  CREDIT_CARD = 'credit_card',
}

/**
 * Account type display configuration
 * Maps account types to their visual representation
 */
export const ACCOUNT_TYPE_CONFIG: Record<AccountTypeCode, AccountTypeConfig> = {
  // Standard types
  [AccountTypeCode.CHECKING]: {
    icon: Landmark,
    label: 'Checking',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/20',
  },
  [AccountTypeCode.SAVINGS]: {
    icon: Building2,
    label: 'Savings',
    color: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-success/30',
  },
  [AccountTypeCode.CREDIT_CARD]: {
    icon: CreditCard,
    label: 'Credit Card',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    borderColor: 'border-accent/30',
  },
  [AccountTypeCode.CASH]: {
    icon: Banknote,
    label: 'Cash',
    color: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-success/30',
  },
  [AccountTypeCode.INVESTMENT]: {
    icon: TrendingUp,
    label: 'Investment',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/30',
  },
  [AccountTypeCode.LOAN]: {
    icon: DollarSign,
    label: 'Loan',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
  },
  [AccountTypeCode.OTHER]: {
    icon: Wallet,
    label: 'Other',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/10',
    borderColor: 'border-border',
  },

  // Legacy type mappings (for backward compatibility)
  [AccountTypeCode.BANK]: {
    icon: Landmark,
    label: 'Bank',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/20',
  },
  [AccountTypeCode.CARD]: {
    icon: CreditCard,
    label: 'Card',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    borderColor: 'border-accent/30',
  },
  [AccountTypeCode.WALLET]: {
    icon: Wallet,
    label: 'Wallet',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/10',
    borderColor: 'border-border',
  },
};

function normalizeAccountType(type: string | AccountType | null | undefined): AccountTypeCode {
  const normalized = (type ?? '').toString().toLowerCase();
  return (Object.values(AccountTypeCode) as string[]).includes(normalized)
    ? (normalized as AccountTypeCode)
    : AccountTypeCode.OTHER;
}

/**
 * Get account type configuration
 * Provides default fallback for unknown types
 * Handles both new and legacy account types
 */
export function getAccountTypeConfig(type: string | AccountType): AccountTypeConfig {
  return ACCOUNT_TYPE_CONFIG[normalizeAccountType(type)];
}

/**
 * Physical cash has no external statement to upload or reconcile against —
 * unlike bank/card/wallet accounts, so reconciliation and statement-upload UI
 * must not be shown for it. Single source of truth for that type check.
 */
export function isCashAccount(type: string | AccountType | null | undefined): boolean {
  return normalizeAccountType(type) === AccountTypeCode.CASH;
}

/** Where invested money sits (Zerodha, PPF, an FD…) — counted in net worth, not in spendable cash. */
export function isInvestmentAccount(type: string | AccountType | null | undefined): boolean {
  return normalizeAccountType(type) === AccountTypeCode.INVESTMENT;
}

/**
 * The bank/institution name shown under an account's name in lists and cards —
 * omitted when it's blank or just repeats the name (e.g. a "Cash" account whose
 * institution field was also set to "Cash"), so the UI doesn't show the same
 * word twice.
 */
export function getAccountSubtitle(account: {
  name?: string | null;
  institutionName?: string | null;
  bankName?: string | null;
}): string | undefined {
  const subtitle = account.institutionName || account.bankName;
  if (!subtitle) return undefined;
  if (subtitle.trim().toLowerCase() === (account.name || '').trim().toLowerCase()) {
    return undefined;
  }
  return subtitle;
}
