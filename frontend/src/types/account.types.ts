/**
 * Account & Balance Type Consolidation
 * Centralized types for accounts, reconciliation, and balance management
 *
 * This file consolidates types previously scattered across:
 * - frontend/src/features/accounts/types/index.ts
 * - frontend/src/features/reconciliation/api/reconciliation.api.ts
 * - frontend/src/features/accounts/config/accountFormConfig.ts
 * - frontend/src/features/accounts/config/accountFilterConfig.ts
 * - shared/types/entities.ts (re-exports)
 */

import { LucideIcon } from 'lucide-react';

// ==================== Re-exports from Shared Types ====================

export type { Account, AccountType, AccountBalanceSnapshot } from '@/types/entities';

// ==================== Account UI & Status Types ====================

/**
 * Extended Account with UI-specific fields
 * Reconciliation status tracked separately from core entity
 */
export interface AccountWithStatus {
  id: string;
  name: string;
  type: string;
  icon?: string | null;
  color?: string | null;
  balance: number;
  currency?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  description?: string;
  institutionName?: string;
  bankName?: string;
  reconciliationStatus?: string;
  accountNumber?: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
  // UI-specific field
  reconciliationStatusUI?: ReconciliationStatus;
}

/**
 * Reconciliation status enum for UI state
 * Backend uses 'none', 'in_progress', 'reconciled'
 */
export type ReconciliationStatus = 'reconciled' | 'in_progress' | 'none' | 'not_started';

/**
 * View mode for accounts list
 */
export type AccountViewMode = 'table' | 'stacked';

/**
 * Sortable fields in accounts list
 */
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
  /** Include archived accounts in the list. Default: false (active only). */
  includeArchived?: boolean;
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
  accountsByType: Record<string, number>;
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
  /** Archives the account (soft delete) — see AccountsService.archive on the backend. */
  onDelete: (accountId: string, accountName: string) => void;
  /** Restores a previously archived account. */
  onRestore: (accountId: string, accountName: string) => void;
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

// ==================== Reconciliation Types ====================

/**
 * Statement transaction from bank CSV/PDF upload
 */
export interface StatementTransaction {
  amount: number;
  date: string;
  description: string;
  referenceNumber?: string;
}

/**
 * DTO: Initiate reconciliation process
 */
export interface StartReconciliationDto {
  accountId: string;
  startDate: string;
  endDate: string;
  statementBalance: number;
  notes?: string;
}

/**
 * DTO: Upload statement transactions
 */
export interface UploadStatementDto {
  transactions: StatementTransaction[];
}

/**
 * DTO: Match a statement transaction to a ledger transaction
 */
export interface MatchTransactionDto {
  reconciliationTransactionId: string;
  transactionId: string;
  isManual?: boolean;
  notes?: string;
}

/**
 * DTO: Unmatch a previously matched transaction
 */
export interface UnmatchTransactionDto {
  reconciliationTransactionId: string;
}

/**
 * DTO: Adjustment for discrepancies (e.g., bank fees, interest)
 */
export interface AdjustmentDto {
  type: string;
  amount: number;
  reason: string;
}

/**
 * DTO: Complete reconciliation with optional adjustments
 */
export interface CompleteReconciliationDto {
  notes?: string;
  adjustments?: AdjustmentDto[];
}

/**
 * DTO: Adjust account balance directly
 */
export interface AdjustBalanceDto {
  amount: number;
  reason: string;
}

// ==================== Account Form Data Types ====================

/**
 * Form data for account creation/editing
 * Inferred from Zod schema: accountSchema
 */
export interface AccountFormData {
  name: string;
  type: 'bank' | 'wallet' | 'cash' | 'card' | 'investment' | 'other';
  balance: number;
  currency?: string;
  description?: string;
}

/**
 * Form data for account filtering
 * Inferred from Zod schema: accountFilterSchema
 */
export interface AccountFilterFormData {
  search?: string;
  type?: string;
  reconciliationStatus?: string;
  minBalance?: string;
  maxBalance?: string;
}

// ==================== Balance & Portfolio Types ====================

/**
 * Portfolio summary across all accounts
 */
export interface PortfolioSummary {
  totalBalance: number;
  totalAccounts: number;
  accountsByType: Record<string, number>;
  balanceByType: Record<string, number>;
  baseCurrency: string;
  snapshotDate: string;
}

/**
 * Balance trend for charting and analytics
 */
export interface BalanceTrend {
  date: string;
  accountId: string;
  balance: number;
  cumulativeBalance?: number;
}

/**
 * Account balance comparison
 */
export interface BalanceComparison {
  accountId: string;
  accountName: string;
  previousBalance: number;
  currentBalance: number;
  change: number;
  changePercentage: number;
  timestamp: string;
}
