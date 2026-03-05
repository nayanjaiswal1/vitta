/**
 * Mobile type definitions
 * Re-exports shared entity types and adds mobile-specific extensions
 */

export type {
  Category,
  Transaction,
  TransactionType,
  TransactionSource,
  TransactionSourceType,
  Account,
  AccountType,
  Tag,
  Budget,
  BudgetPeriod,
  Group,
  GroupMember,
  GroupTransaction,
  GroupTransactionSplit,
  LendBorrow,
  LendBorrowTransaction,
  LendBorrowType,
  LendBorrowStatus,
  Contact,
  User,
} from '@shared/types';

import type { Category, Budget, Transaction } from '@shared/types';

// ==================== Mobile-Specific Types ====================

export interface TransactionItem {
  id: string;
  name: string;
  amount: number;
  category?: Category;
}

export interface BudgetAlert {
  id: string;
  threshold: number;
  triggered: boolean;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
  isPaid: boolean;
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
}
