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
 * Account type display configuration
 * Maps account types to their visual representation
 */
export const ACCOUNT_TYPE_CONFIG: Record<string, AccountTypeConfig> = {
  // Standard types
  checking: {
    icon: Landmark,
    label: 'Checking',
    color: 'text-primary600',
    bgColor: 'bg-primary/1050',
    borderColor: 'border-primary/20200',
  },
  savings: {
    icon: Building2,
    label: 'Savings',
    color: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-green-200',
  },
  credit_card: {
    icon: CreditCard,
    label: 'Credit Card',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
  },
  cash: {
    icon: Banknote,
    label: 'Cash',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
  },
  investment: {
    icon: TrendingUp,
    label: 'Investment',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
  },
  loan: {
    icon: DollarSign,
    label: 'Loan',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
  },
  other: {
    icon: Wallet,
    label: 'Other',
    color: 'text-muted',
    bgColor: 'bg-muted/10',
    borderColor: 'border-gray-200',
  },

  // Legacy type mappings (for backward compatibility)
  bank: {
    icon: Landmark,
    label: 'Bank',
    color: 'text-primary600',
    bgColor: 'bg-primary/1050',
    borderColor: 'border-primary/20200',
  },
  card: {
    icon: CreditCard,
    label: 'Card',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
  },
  wallet: {
    icon: Wallet,
    label: 'Wallet',
    color: 'text-muted',
    bgColor: 'bg-muted/10',
    borderColor: 'border-gray-200',
  },
};

/**
 * Get account type configuration
 * Provides default fallback for unknown types
 * Handles both new and legacy account types
 */
export function getAccountTypeConfig(type: string | AccountType): AccountTypeConfig {
  // Normalize type to lowercase for case-insensitive matching
  const normalizedType = type?.toLowerCase() || 'other';

  // Return config or fallback to 'other'
  return ACCOUNT_TYPE_CONFIG[normalizedType] || ACCOUNT_TYPE_CONFIG.other;
}
