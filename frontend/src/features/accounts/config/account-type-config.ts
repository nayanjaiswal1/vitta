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
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/20',
  },
  savings: {
    icon: Building2,
    label: 'Savings',
    color: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-success/30',
  },
  credit_card: {
    icon: CreditCard,
    label: 'Credit Card',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    borderColor: 'border-accent/30',
  },
  cash: {
    icon: Banknote,
    label: 'Cash',
    color: 'text-success',
    bgColor: 'bg-success/10',
    borderColor: 'border-success/30',
  },
  investment: {
    icon: TrendingUp,
    label: 'Investment',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/30',
  },
  loan: {
    icon: DollarSign,
    label: 'Loan',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
  },
  other: {
    icon: Wallet,
    label: 'Other',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/10',
    borderColor: 'border-border',
  },

  // Legacy type mappings (for backward compatibility)
  bank: {
    icon: Landmark,
    label: 'Bank',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    borderColor: 'border-primary/20',
  },
  card: {
    icon: CreditCard,
    label: 'Card',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    borderColor: 'border-accent/30',
  },
  wallet: {
    icon: Wallet,
    label: 'Wallet',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/10',
    borderColor: 'border-border',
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
