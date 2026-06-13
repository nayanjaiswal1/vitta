/**
 * Consolidated Transaction Types
 * Single source of truth for all transaction-related types across the frontend
 * Re-exports core types from shared entities and consolidates component-level types
 */

// ==================== Core Entity Types (Re-exported from Shared) ====================

export type {
  Transaction,
  TransactionLineItem,
  TransactionAttachment,
  TransactionDocumentSummary,
  TransactionParticipant,
  TransactionSettlementRecord,
  TransactionBalanceParticipantSummary,
  TransactionBalanceSummary,
  TransactionSettlementSuggestion,
  TransactionCollaboration,
  TransactionActivityEntry,
  ChatTransactionCard,
} from '@shared/types/entities';

export type {
  TransactionType,
  TransactionSource,
  TransactionSourceType,
  TransactionDirection,
  TransactionScope,
  TransactionStatus,
  PaymentMode,
  ParticipantKind,
  SplitMethod,
} from '@shared/types/entities';

// ==================== Component-Level Form Types ====================

/**
 * Transaction form data
 * Matches the schema in transactionFormConfig.ts
 * This is the type for all transaction form operations
 */
export interface TransactionFormData {
  type: 'expense' | 'income';
  amount?: number;
  description: string;
  date: string;
  accountId: string;
  categoryId?: string;
  tagIds?: string[];
  notes?: string;
  sourceType?: 'manual' | 'investment' | 'shared_expense' | 'lend_borrow' | 'group' | 'recurring';
  sourceId?: string | null;
  scope?: 'personal' | 'shared' | 'group' | 'family' | 'lend' | 'borrow';
  status?: 'pending' | 'confirmed' | 'settled' | 'cancelled';
}

/**
 * Transaction suggestion from AI pattern detection
 */
export interface TransactionSuggestion {
  patternId: string;
  description: string;
  merchantName?: string;
  type: 'income' | 'expense' | 'transfer';
  categoryId?: string;
  accountId?: string;
  tagIds?: string[];
  amount?: number;
  location?: string;
  notes?: string;
  confidence: number;
  usageCount: number;
  lastUsedAt: Date;
}

/**
 * Filters for transaction queries
 */
export interface TransactionsFilters {
  type?: 'income' | 'expense';
  accountId?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  isMerged?: boolean;
}

/**
 * Simplified transaction for display in modals
 * Used in MergeConfirmModal and DuplicatesPage
 */
export interface TransactionDisplay {
  id: string;
  description: string;
  amount: number;
  date: Date;
  accountId?: string;
  accountName?: string;
  categoryId?: string;
  categoryName?: string;
  confidence?: number;
}

/**
 * Duplicate detection result
 * Unified type for duplicate groups used in detection and merging
 */
export interface DuplicateGroup {
  transactions: TransactionDisplay[];
  confidence: number;
  reason?: string;
}

export interface DuplicatesResponse {
  groups: DuplicateGroup[];
  totalGroups: number;
}

// ==================== Split Types ====================

/**
 * SplitType - Unified type for split methods
 * Supports both string literal and enum-style usage
 */
export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

/**
 * Split type configuration for UI
 */
export interface SplitTypeConfig {
  type: SplitType;
  icon: React.ComponentType<any>;
  label: string;
  description?: string;
}

// ==================== Group/Shared Expense Types ====================

/**
 * Participant split details for group expenses
 */
export interface ParticipantSplit {
  memberId: string;
  amount: number;
  percentage: number;
  shares: number;
  isParticipating: boolean;
}

/**
 * Add expense form data for groups
 */
export interface AddExpenseFormData {
  description: string;
  amount: string;
  date: string;
  paidBy: string;
  splitType: SplitType;
}

/**
 * Member for group expense operations
 */
export interface GroupMember {
  id: string;
  userId?: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  isExternalContact?: boolean;
  externalName?: string;
}

// ==================== Merge Operation Types ====================

/**
 * Merge confirmation data
 */
export interface MergeConfirmData {
  primaryId: string;
  duplicateIds: string[];
  group: DuplicateGroup;
}

/**
 * Merge operation parameters
 */
export interface MergeOperationParams {
  primaryId: string;
  duplicateIds: string[];
}

// ==================== Transaction State Types ====================

/**
 * Transaction selection state for duplicates page
 */
export interface TransactionSelectionState {
  [groupIndex: number]: string;
}

// ==================== API Response Types ====================

/**
 * Bulk import response
 */
export interface BulkImportResponse {
  results: Array<{
    transaction: TransactionDisplay;
    status: 'success' | 'error';
    error?: string;
  }>;
}

/**
 * Parsed transaction from import (CSV/statement)
 * Minimal version for simple parsing
 */
export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId?: string;
  accountId?: string;
}

/**
 * Parsed transaction from statement with additional details
 * Extended version used in bulk import flows
 */
export interface ParsedStatementTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'debit' | 'credit';
  balance?: number;
  reference?: string;
  category?: string;
}

/**
 * Parsed transaction from email extraction
 * Includes AI confidence and merchant details
 */
export interface ParsedEmailTransaction {
  amount: number;
  currency?: string;
  date: string;
  description: string;
  merchant?: string;
  type: 'income' | 'expense';
  confidence: number;
  saved?: boolean;
  transactionId?: string;
}

/**
 * Editable transaction for bulk import
 * Adds editing capabilities and transaction linking
 */
export interface EditableTransaction extends ParsedStatementTransaction {
  id: string;
  originalIndex: number;
  editedDescription?: string;
  editedAmount?: number;
  editedDate?: string;
  editedType?: 'debit' | 'credit';
  transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow' | 'group';
  categoryId?: string;
  transferToAccountId?: string;
  tags?: string[];
  notes?: string;
  skip?: boolean;
  isSelfTransfer?: boolean;
  linkedTransactionIndex?: number;
  isDuplicate?: boolean;
  duplicateReason?: string;
  lendBorrowId?: string;
  groupTransactionId?: string;
}
