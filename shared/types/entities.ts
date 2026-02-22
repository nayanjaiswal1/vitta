/**
 * Shared entity type definitions
 * Single source of truth for domain models across the application
 */

// ==================== Transaction Types ====================

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId: string;
  accountId: string;
  notes?: string;
  isVerified?: boolean;
  isMerged?: boolean;
  mergedIntoId?: string;
  mergedAt?: string;
  attachments?: string[];
  sourceType?: 'manual' | 'investment' | 'shared_expense' | 'recurring';
  sourceId?: string | null;
  source?: 'manual' | 'email' | 'file_import' | 'api' | 'chat';
  metadata?: Record<string, unknown>;
  tags?: Tag[];
  category?: Category;
  account?: Account;
  lineItems?: TransactionLineItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionLineItem {
  id: string;
  transactionId: string;
  categoryId: string;
  description: string;
  amount: number;
  sortOrder: number;
  category?: Category;
}

export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionSource = 'manual' | 'email' | 'file_import' | 'api' | 'chat';
export type TransactionSourceType = 'manual' | 'investment' | 'shared_expense' | 'recurring';

// ==================== Category Types ====================

export interface Category {
  id: string;
  name: string;
  icon?: string | null;
  color?: string | null;
  type?: 'income' | 'expense' | 'both';
  description?: string;
  parentId?: string | null;
  parent?: Category;
  children?: Category[];
  isDefault?: boolean;
  isActive?: boolean;
  isArchived?: boolean;
  isReadOnly?: boolean;
  usageCount?: number;
  userId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type CategoryType = 'income' | 'expense' | 'both';

// ==================== Account Types ====================

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  icon?: string | null;
  color?: string | null;
  balance: number;
  currency?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  description?: string;
  institutionName?: string;
  accountNumber?: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AccountType = 'bank' | 'wallet' | 'cash' | 'card' | 'investment' | 'loan' | 'other' | 'checking' | 'savings' | 'credit_card';

// ==================== Budget Types ====================

export interface Budget {
  id: string;
  name: string;
  amount: number;
  spent?: number;
  type: 'category' | 'total' | 'account';
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  categoryId?: string | null;
  accountId?: string | null;
  alertThreshold?: number;
  alertEnabled?: boolean;
  isActive?: boolean;
  userId: string;
  category?: Category;
  account?: Account;
  createdAt?: string;
  updatedAt?: string;
}

export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

// ==================== Tag Types ====================

export interface Tag {
  id: string;
  name: string;
  color?: string | null;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Group Types ====================

export interface Group {
  id: string;
  name: string;
  description?: string;
  icon?: string | null;
  color?: string | null;
  currency?: string;
  isActive?: boolean;
  createdBy: string;
  members?: GroupMember[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: GroupMemberRole;
  isActive?: boolean;
  user?: User;
  group?: Group;
  joinedAt?: string;
}

export type GroupMemberRole = 'owner' | 'admin' | 'member';

export interface GroupTransaction {
  id: string;
  groupId: string;
  description: string;
  amount: number;
  paidBy: string;
  splitType: 'equal' | 'percentage' | 'exact';
  date: string;
  categoryId?: string;
  notes?: string;
  splits?: GroupTransactionSplit[];
  group?: Group;
  category?: Category;
  payer?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface GroupTransactionSplit {
  id: string;
  groupTransactionId: string;
  userId: string;
  amount: number;
  percentage?: number;
  isPaid?: boolean;
  paidAt?: string;
  user?: User;
}

// ==================== Lend/Borrow Types ====================

export interface LendBorrow {
  id: string;
  type: 'lend' | 'borrow';
  contactId: string;
  amount: number;
  currency?: string;
  description: string;
  date: string;
  dueDate?: string | null;
  status: LendBorrowStatus;
  reminderEnabled?: boolean;
  notes?: string;
  userId: string;
  contact?: Contact;
  transactions?: LendBorrowTransaction[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LendBorrowTransaction {
  id: string;
  lendBorrowId: string;
  amount: number;
  type: 'payment' | 'adjustment';
  date: string;
  notes?: string;
  createdAt?: string;
}

export type LendBorrowType = 'lend' | 'borrow';
export type LendBorrowStatus = 'active' | 'partially_settled' | 'settled' | 'cancelled';

export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== User Types ====================

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string | null;
  currency?: string;
  timezone?: string;
  language?: string;
  isActive?: boolean;
  isDemo?: boolean;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Notification Types ====================

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string | null;
  data?: Record<string, unknown>;
  createdAt?: string;
}

export type NotificationType =
  | 'budget_alert'
  | 'bill_reminder'
  | 'group_invite'
  | 'payment_received'
  | 'system';

// ==================== Investment Types ====================

export interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  investedAmount: number;
  currentValue: number;
  currency?: string;
  investmentDate: string;
  maturityDate?: string;
  broker?: string;
  accountNumber?: string;
  notes?: string;
  isActive?: boolean;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type InvestmentType = 'stocks' | 'mutual_funds' | 'bonds' | 'crypto' | 'fixed_deposit' | 'real_estate' | 'gold' | 'other';

// ==================== Balance Snapshot Types ====================

export interface AccountBalanceSnapshot {
  id: string;
  userId: string;
  accountId: string;
  snapshotDate: string;
  balance: number;
  isManualEntry: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BalanceMatrixResponse {
  accounts: Array<{
    id: string;
    name: string;
    type: string;
    icon?: string | null;
    color?: string | null;
    currency: string;
  }>;
  dates: string[];
  snapshots: Record<string, Record<string, AccountBalanceSnapshot>>;
}

export interface UpsertSnapshotResponse {
  snapshot: AccountBalanceSnapshot;
  previousBalance: number | null;
  difference: number | null;
}

// ==================== Utility Types ====================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

// ==================== Household Types ====================

export interface Household {
  id: string;
  name: string;
  description?: string;
  currency: string;
  timezone: string;
  maxMembers: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdMember {
  id: string;
  householdId: string;
  userId: string;
  role: HouseholdRole;
  status: MembershipStatus;
  joinedAt: string;
  user?: User;
}

export type HouseholdRole = 'owner' | 'co_admin' | 'adult_member' | 'teen' | 'child' | 'guest';
export type MembershipStatus = 'active' | 'suspended' | 'invited';

// ==================== Spending Limit Types ====================

export interface SpendingLimit {
  id: string;
  householdId: string;
  memberId?: string;
  categoryId?: string;
  accountId?: string;
  amount: number;
  period: SpendingLimitPeriod;
  enforcementMode: EnforcementMode;
  alertThresholds: number[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SpendingLimitPeriod = 'daily' | 'weekly' | 'monthly' | 'custom';
export type EnforcementMode = 'hard' | 'soft' | 'alert_only';

// ==================== Allowance Types ====================

export interface Allowance {
  id: string;
  householdId: string;
  memberId: string;
  amount: number;
  frequency: AllowanceFrequency;
  nextPaymentDate: string;
  payoutAccountId?: string;
  autoCreateTransaction: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AllowanceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

// ==================== Form Types ====================

export interface FormField<T = any> {
  name: keyof T;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required?: boolean;
  validation?: Record<string, unknown>;
  options?: Array<{ label: string; value: string | number }>;
  defaultValue?: T;
  disabled?: boolean;
  helperText?: string;
}

export type FormFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'date'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'textarea'
  | 'currency'
  | 'file';
