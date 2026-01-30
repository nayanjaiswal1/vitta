/**
 * Account feature type definitions
 * Production-ready types with strict typing and discriminated unions
 */

import { Account as BaseAccount, AccountType } from '@/types/entities';
import { LucideIcon } from 'lucide-react';

/**
 * Extended Account with UI-specific fields
 * Reconciliation status tracked separately from core entity
 */
export interface AccountWithStatus extends BaseAccount {
  reconciliationStatus?: ReconciliationStatus;
}

// Backend uses 'none', 'in_progress', 'reconciled'
export type ReconciliationStatus = 'reconciled' | 'in_progress' | 'none' | 'not_started';

export type AccountViewMode = 'table' | 'stacked';

export type AccountSortField = 'name' | 'balance' | 'type' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

/**
 * Filter state for accounts list
 * Server-side filtering ready
 */
export interface AccountFilters {
  searchTerm: string;
  accountType: string; // Allow any string for flexibility with backend types
  reconciliationStatus: string; // Allow any string for flexibility
  minBalance?: number;
  maxBalance?: number;
}

/**
 * Modal state using discriminated union
 * Prevents invalid state combinations
 */
export type AccountModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; accountId: string; account: AccountWithStatus };

/**
 * Account statistics for status bar
 * Calculated from filtered accounts
 */
export interface AccountStatistics {
  totalBalance: number;
  totalAccounts: number;
  accountsByType: Record<AccountType, number>;
  reconciledCount: number;
  inProgressCount: number;
  notReconciledCount: number;
}

/**
 * Account action handlers
 * Separated for testability
 */
export interface AccountActions {
  onView: (accountId: string) => void;
  onEdit: (account: AccountWithStatus) => void;
  onDelete: (accountId: string, accountName: string) => void;
  onReconcile: (account: AccountWithStatus) => void;
}

/**
 * Icon mapping for account types
 * Configuration, not logic
 */
export interface AccountTypeConfig {
  icon: LucideIcon;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}
