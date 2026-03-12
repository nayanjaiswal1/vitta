/**
 * API Response Type Definitions
 * These types reflect the actual data returned by API endpoints after the axios interceptor unwraps response.data
 */

import type {
  User,
  Account,
  Transaction,
  Category,
  Tag,
  Budget,
  Group,
  GroupMember,
  GroupTransaction,
  LendBorrow,
  Notification,
  Contact,
} from './entities';

// ==================== Auth API Types ====================

export interface AuthResponse {
  user: User;
  token?: string;
  requiresTwoFactor?: boolean;
}

export interface TwoFactorSetupResponse {
  secret: string;
  qrCode: string;
}

// ==================== Session API Types ====================

export interface Session {
  id: string;
  userId: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  lastActiveAt: string;
  expiresAt?: string;
  isCurrent?: boolean;
  createdAt: string;
}

// ==================== Notification API Types ====================

export interface NotificationResponse {
  notifications: Notification[];
  unreadCount: number;
}

export interface UnreadCountResponse {
  count: number;
}

// ==================== Group API Types ====================

export interface GroupWithMembers extends Group {
  members: GroupMember[];
  totalExpenses?: number;
  yourBalance?: number;
  expenseCount?: number;
}

export interface AddMemberResponse {
  id: string;
  members: GroupMember[];
}

// ==================== Analytics API Types ====================

export interface AnalyticsOverview {
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
  averageTransaction: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface TrendData {
  date: string;
  income: number;
  expenses: number;
  net: number;
}

// ==================== AI API Types ====================

export interface CategorizeResponse {
  categoryId: string;
  confidence: number;
  category?: Category;
}

export interface ReceiptData {
  merchantName?: string;
  date?: string;
  amount?: number;
  currency?: string;
  items?: Array<{
    description: string;
    amount: number;
  }>;
}

export interface BudgetSuggestion {
  categoryId: string;
  categoryName: string;
  suggestedAmount: number;
  reasoning: string;
}

export interface DuplicateGroup {
  transactions: Transaction[];
  confidence: number;
  reason: string;
}

// ==================== Insights API Types ====================

export interface InsightsResponse {
  summary: {
    totalIncome: number;
    totalExpenses: number;
    netSavings: number;
    topCategory: string;
    totalInsights?: number;
    byType?: Record<string, number>;
    bySeverity?: Record<string, number>;
  };
  insights: Array<{
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'success';
    data?: any;
  }>;
  generatedAt: string;
  period: {
    startDate: string;
    endDate: string;
  };
  financialHealth?: FinancialHealth;
  savingsOpportunities?: Array<{
    id: string;
    category: string;
    description: string;
    potentialSavings: number;
    difficulty: 'easy' | 'medium' | 'hard';
    timeframe: 'immediate' | 'short_term' | 'long_term';
    actionable: string;
  }>;
  categoryTrends?: Array<{
    category: string;
    currentMonth: number;
    lastMonth: number;
    change: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>;
  predictions?: {
    nextMonthExpenses: number;
    expectedSavings: number;
    budgetRisks: string[];
    confidence: number;
  };
}

export interface FinancialHealth {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  status?: 'excellent' | 'good' | 'fair' | 'needs_improvement';
  factors?: Array<{
    name: string;
    score: number;
    impact: 'positive' | 'negative' | 'neutral';
  }>;
  breakdown?: {
    savingsRate: { score: number; value: number };
    budgetAdherence: { score: number; value: number };
    expenseRatio: { score: number; value: number };
    stability: { score: number; value: number };
  };
  trend?: {
    change: number;
    direction: 'up' | 'down' | 'stable';
  };
  recommendations?: string[];
}

// ==================== Import API Types ====================

export interface ImportLog {
  id: string;
  type: string;
  fileName: string;
  description?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
}

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId?: string;
  accountId?: string;
}

export interface BulkImportResponse {
  results: Array<{
    transaction: Transaction;
    status: 'success' | 'error';
    error?: string;
  }>;
}

// ==================== Report API Types ====================
// NOTE: Report, GeneratedReport, ReportData, and ReportTemplate are defined in features/reports/types/index.ts
// and re-exported from types/index.ts to avoid duplication

export interface ReportsResponse {
  reports: any[]; // Temporarily use any[] to avoid circular dependency - will be typed via Report from reports/types
  total: number;
}

// ==================== Audit API Types ====================

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  entityType: string;
  description?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AuditLogResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==================== Transaction Navigation Types ====================

export interface TransactionSourceLink {
  sourceType: string;
  sourceId: string;
  navigationUrl: string;
}

// ==================== Dashboard Types ====================

export interface DashboardPreferences {
  widgets?: {
    id: string;
    type: string;
    config: Record<string, any>;
  }[];
}

export interface CategoryStat {
  categoryId: string;
  categoryName: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  categoryId?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  status: 'on_track' | 'behind' | 'achieved';
}

export interface CashFlowData {
  date: string;
  income: number;
  expenses: number;
  balance: number;
}

// ==================== Suggestion Types ====================

export interface Suggestion {
  id: string;
  type: string;
  data: Record<string, any>;
  score: number;
}

// ==================== Email API Types ====================

export interface EmailConnection {
  id: string;
  provider: string;
  email: string;
  isActive: boolean;
  lastSyncedAt?: string;
}

// ==================== Admin API Types ====================

export interface SystemStats {
  totalUsers: number;
  activeUsers: number;
  totalTransactions: number;
  totalAccounts: number;
}

// ==================== Investment API Types ====================

export interface Investment {
  id: string;
  symbol: string;
  name: string;
  type: 'stock' | 'bond' | 'mutual_fund' | 'etf' | 'crypto' | 'real_estate' | 'other';
  quantity: number;
  investedAmount: number;
  currentValue: number;
  purchaseDate: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Portfolio {
  totalValue: number;
  totalInvested: number;
  totalReturn: number;
  returnPercentage: number;
  totalCurrentValue: number;
  totalROI: number;
  totalROIPercentage: number;
  investments: Investment[];
}

// ==================== Reminder API Types ====================

export interface Reminder {
  id: string;
  title: string;
  amount?: number;
  reminderDate: string;
  frequency: 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  notes?: string;
  isDismissed: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
