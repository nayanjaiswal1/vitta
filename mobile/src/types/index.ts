/**
 * Mobile type definitions
 * Re-exports shared entity types and adds mobile-specific extensions
 */

export type {
  Category,
  TransactionType,
  TransactionSource,
  TransactionSourceType,
  AccountType,
  Tag,
  BudgetPeriod,
  GroupMemberRole,
  GroupTransaction,
  GroupTransactionSplit,
  LendBorrowTransaction,
  LendBorrowType,
  Contact,
  User,
} from '@shared/types';

import type { Category } from '@shared/types';

// ==================== Mobile Transaction ====================
// Extends the shared Transaction with mobile-specific fields

export interface TransactionItem {
  id: string;
  name: string;
  amount: number;
  category?: Category;
}

export interface Transaction {
  id: string;
  date: string;
  description?: string;
  merchant?: string;
  merchantName?: string | null;
  amount: number;
  type: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow' | 'group';
  direction?: import('@shared/types').TransactionDirection;
  scope?: import('@shared/types').TransactionScope;
  status?: import('@shared/types').TransactionStatus;
  paymentMode?: import('@shared/types').PaymentMode | null;
  reviewRequired?: boolean;
  reviewNotes?: string | null;
  categoryId?: string;
  accountId?: string;
  notes?: string;
  tags?: import('@shared/types').Tag[];
  category?: Category;
  account?: Account;
  items?: TransactionItem[];
  attachments?: import('@shared/types').TransactionAttachment[];
  documentSummary?: import('@shared/types').TransactionDocumentSummary | null;
  collaboration?: import('@shared/types').TransactionCollaboration | null;
  activity?: import('@shared/types').TransactionActivityEntry[];
  groupExpenseId?: string;
  lendBorrowId?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Mobile Account ====================

export interface Account {
  id: string;
  name: string;
  type: import('@shared/types').AccountType;
  icon?: string | null;
  color?: string | null;
  balance: number;
  currency: string;
  isActive?: boolean;
  description?: string;
  bankName?: string;         // mobile alias for institutionName
  institutionName?: string;
  accountNumber?: string;
  isAutoCreated?: boolean;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Mobile Budget ====================

export interface Budget {
  id: string;
  name: string;
  amount: number;
  spent: number;
  type?: string;
  period: import('@shared/types').BudgetPeriod;
  startDate?: string;
  endDate?: string;
  categoryId?: string | null;
  category?: Category;
  isActive?: boolean;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Mobile Group ====================

export interface Group {
  id: string;
  name: string;
  description?: string;
  members: GroupMember[];
  expenses: GroupExpense[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GroupMember {
  id: string;
  name: string;
  userId?: string;
  email?: string;
}

export interface GroupExpense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splits: ExpenseSplit[];
  date: string;
  category?: Category;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
  isPaid: boolean;
}

// ==================== Mobile LendBorrow ====================

export interface LendBorrow {
  id: string;
  personName: string;
  amount: number;
  type: 'lend' | 'borrow';
  status: 'pending' | 'repaid';
  notes?: string;
  relatedTransactionId?: string;
  date: string;
  dueDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type LendBorrowStatus = 'pending' | 'repaid';

// ==================== Analytics ====================

export interface SpendingByCategory {
  category: Category;
  amount: number;
  percentage: number;
  count: number;
}

export interface SpendingByMerchant {
  merchant: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyData {
  month: string;
  income: number;
  expense: number;
}

export interface AnalyticsSummary {
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  spendingByCategory: SpendingByCategory[];
  spendingByMerchant: SpendingByMerchant[];
  monthlyComparison: MonthlyData[];
}

export interface DashboardStats {
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  budgetStatus: Budget[];
  recentTransactions: Transaction[];
  monthlySpending: number;
  spendingByCategory?: SpendingByCategory[];
}

export interface BudgetAlert {
  id: string;
  threshold: number;
  triggered: boolean;
}
