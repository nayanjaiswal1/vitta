/**
 * Account feature type definitions
 * DEPRECATED: Re-exports from frontend/src/types/account.types.ts
 * Use @/types/account.types directly for new code
 */

export type {
  // Re-exports from shared types
  Account,
  AccountType,
  AccountBalanceSnapshot,
  // Account UI & Status Types
  AccountWithStatus,
  ReconciliationStatus,
  AccountViewMode,
  AccountSortField,
  SortDirection,
  AccountFilters,
  AccountModalState,
  AccountStatistics,
  AccountActions,
  AccountTypeConfig,
  // Reconciliation Types
  StatementTransaction,
  StartReconciliationDto,
  UploadStatementDto,
  MatchTransactionDto,
  UnmatchTransactionDto,
  AdjustmentDto,
  CompleteReconciliationDto,
  AdjustBalanceDto,
  // Form Data Types
  AccountFormData,
  AccountFilterFormData,
  // Balance & Portfolio Types
  PortfolioSummary,
  BalanceTrend,
  BalanceComparison,
} from '@/types/account.types';
