/**
 * Budget & Analytics Type Consolidation
 * Centralizes all budget, analytics, insights, goals, and related financial types
 */

// ==================== Budget Types ====================

export interface Budget {
  id: string;
  name: string;
  amount: number;
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
  startDate: string;
  endDate: string;
  categoryId?: string;
  tagId?: string;
  groupId?: string;
  type?: 'category' | 'tag' | 'overall' | 'group';
  alertThreshold?: number;
  alertEnabled?: boolean;
  description?: string;
  notes?: string;
  spent?: number;
  remaining?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
export type BudgetType = 'category' | 'tag' | 'overall' | 'group';

export interface BudgetFilters extends Record<string, unknown> {
  period?: BudgetPeriod;
  categoryId?: string;
  status?: 'active' | 'exceeded' | 'warning'; // <75%, >=100%, 75-99%
  search?: string;
  year?: number;
  month?: number;
  [key: string]: unknown;
}

export interface BudgetFormData {
  name: string;
  amount: number;
  period: BudgetPeriod;
  type: BudgetType;
  budgetMonth?: string; // Format: YYYY-MM
  startDate: string;
  endDate: string;
  categoryId?: string;
  tagId?: string;
  groupId?: string;
  alertEnabled?: boolean;
  alertThreshold?: number;
  notes?: string;
}

export interface BudgetSuggestion {
  categoryId: string;
  categoryName: string;
  suggestedAmount: number;
  reasoning: string;
}

export interface UseBudgetByPeriodParams {
  year: number;
  month?: number;
}

// ==================== Goal Types ====================

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  status: 'on_track' | 'behind' | 'achieved';
}

// ==================== Analytics Types ====================

export interface AnalyticsOverview {
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
  averageTransaction: number;
}

export interface AnalyticsSummaryData {
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  transactionCount: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface CategoryStat {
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

export interface CashFlowData {
  date: string;
  income: number;
  expenses: number;
  balance: number;
}

export interface AnalyticsFilters extends Record<string, unknown> {
  startDate?: string;
  endDate?: string;
  accountId?: string;
  categoryId?: string;
  type?: 'income' | 'expense' | 'both';
  groupBy?: 'day' | 'week' | 'month' | 'year';
  preset?:
    | 'thisWeek'
    | 'thisMonth'
    | 'thisQuarter'
    | 'thisYear'
    | 'lastMonth'
    | 'last3Months'
    | 'last6Months'
    | 'last12Months';
}

// ==================== Insight Types ====================

export enum InsightType {
  SPENDING = 'spending',
  BUDGET = 'budget',
  SAVINGS = 'savings',
  ANOMALY = 'anomaly',
  TREND = 'trend',
  HEALTH = 'health',
  PREDICTION = 'prediction',
}

export enum InsightSeverity {
  INFO = 'info',
  WARNING = 'warning',
  SUCCESS = 'success',
  ERROR = 'error',
}

export interface Insight {
  id: string;
  type: string;
  severity: InsightSeverity | 'info' | 'warning' | 'success' | 'error';
  title: string;
  description: string;
  actionable?: string;
  impact?: string;
  category?: string;
  amount?: number;
  percentage?: number;
  relatedData?: any;
  message?: string;
  data?: any;
  createdAt: Date | string;
}

export interface SavingsOpportunity {
  id: string;
  category: string;
  description: string;
  potentialSavings: number;
  difficulty: 'easy' | 'medium' | 'hard';
  timeframe: 'immediate' | 'short_term' | 'long_term';
  actionable: string;
}

export interface CategoryTrend {
  category: string;
  currentMonth: number;
  lastMonth: number;
  threeMonthAvg?: number;
  change: number;
  changePercentage?: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  seasonality?: string;
}

export interface Prediction {
  category: string;
  predictedAmount: number;
  confidence: number;
  historicalAverage: number;
  basis: string;
}

// ==================== Financial Health Types ====================

export interface FinancialHealth {
  score: number;
  grade?: 'A' | 'B' | 'C' | 'D' | 'F';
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

// ==================== Insights Response Types ====================

export interface InsightsResponse {
  summary: {
    totalIncome?: number;
    totalExpenses?: number;
    netSavings?: number;
    topCategory?: string;
    totalInsights?: number;
    byType?: Record<string, number>;
    bySeverity?: Record<string, number>;
  };
  insights: Insight[];
  generatedAt: Date | string;
  period: {
    startDate: string;
    endDate: string;
  };
  financialHealth?: FinancialHealth;
  savingsOpportunities?: SavingsOpportunity[];
  categoryTrends?: CategoryTrend[];
  predictions?: {
    nextMonthExpenses: number;
    expectedSavings: number;
    budgetRisks: string[];
    confidence: number;
    byCategory?: Prediction[];
  };
}

export interface InsightsOptions {
  startDate?: string;
  endDate?: string;
  types?: InsightType[];
  useAI?: boolean;
  includePredictions?: boolean;
}

// ==================== Date Range Types ====================

export type DatePreset =
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisYear'
  | 'custom';

export interface DateRange {
  start: string;
  end: string;
}

// ==================== Bill & Reminder Types ====================

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  categoryId?: string;
}
