/**
 * API Response Type Definitions & Service Types Consolidation
 *
 * This comprehensive file consolidates:
 * - API endpoint response types (auth, group, analytics, etc.)
 * - Chat/Message types and AI integration types
 * - File handling types
 * - Filter, sort, pagination, and query types
 * - Export types and configurations
 * - Service response helpers
 * - Generic utility types for API operations
 *
 * ORGANIZATION:
 * 1. Re-exports from common.types (UI/filter patterns)
 * 2. Generic API query and filter types
 * 3. Auth & Session APIs
 * 4. Domain-specific APIs (Groups, Analytics, AI, etc.)
 * 5. Chat & Message types
 * 6. File handling & export types
 * 7. Service response wrappers
 *
 * USAGE:
 * Import types from '@/types/api.types' or the central '@/types' export.
 * For feature-specific types, import from feature folders and re-export here
 * when those types are used across multiple features.
 */

import type { User, Transaction, Category, Notification } from './entities';
import type { ErrorResponse, FilterType } from './common.types';

// ==================== Re-exports from common.types ====================
// These consolidate UI component, filter, and common patterns

export type {
  FilterType,
  FilterConfig,
  FilterOption,
  FiltersProps,
  ExportFormat,
  ExportEntity,
  ExportOptions,
  SortDirection,
  PaginationParams,
  FieldType,
  SelectOption,
  ErrorResponse,
  MultiSelectOption,
  CreatableMultiSelectProps,
  ViewMode,
  SortConfig,
  PaginationMeta,
  DateRange,
  NumberRange,
  ListResponse,
  LoadingState,
  AsyncState,
  ActionHandler,
  RowActions,
  FieldError as FieldErrorResponse,
  ValidationResult,
  ModalState,
  ConfirmDialogOptions,
  AccessibilityProps,
  ComponentSize,
  ComponentVariant,
  ColorToken,
  Status,
  BadgeSeverity,
  SearchFilterState,
} from './common.types';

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
// Re-export from group.types for consolidation
export type { GroupWithMembers, AddMemberResponse, GroupsFilters } from './group.types';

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

// ==================== Transaction Import Types ====================
// CONSOLIDATED: ParsedTransaction and BulkImportResponse are now defined in transaction.types.ts
// Re-exporting from there for backward compatibility with existing imports
export type { ParsedTransaction, BulkImportResponse } from './transaction.types';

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

// ==================== Generic API Query & Filter Types ====================

/**
 * Generic sort configuration for any entity
 * Extends SortConfig from common.types with stronger typing
 * @template T - The entity type being sorted
 *
 * @example
 * const sort: SortOptions<Transaction> = {
 *   field: 'date',
 *   direction: 'desc'
 * };
 */
export interface SortOptions<T = any> {
  field: keyof T | string;
  direction: 'asc' | 'desc';
}

/**
 * Complete query parameters combining pagination, sorting, and filters
 * Standard interface for API queries across all features
 *
 * @template T - Entity type for type-safe field sorting
 *
 * @example
 * const query: QueryParams<Transaction> = {
 *   page: 1,
 *   limit: 50,
 *   sort: { field: 'date', direction: 'desc' },
 *   filters: { accountId: 'acc-123', type: 'expense' },
 *   search: 'coffee',
 *   searchFields: ['description', 'note']
 * };
 */
export interface QueryParams<T = any> {
  page?: number;
  limit?: number;
  offset?: number;
  pageSize?: number;
  sort?: SortOptions<T>;
  filters?: Record<string, any>;
  search?: string;
  searchFields?: string[];
}

/**
 * Generic filter configuration pattern for building filters
 * Used to configure filter UI and query building
 *
 * @template T - Entity type for type-safe filter keys
 *
 * @example
 * interface TransactionFilters {
 *   accountId?: string;
 *   categoryId?: string;
 *   dateRange?: DateRangeFilter;
 *   minAmount?: number;
 *   maxAmount?: number;
 * }
 */
export interface FilterPattern<T = any> {
  key: keyof T | string;
  type: FilterType;
  label: string;
  defaultValue?: any;
  options?: Array<{ label: string; value: any }>;
}

/**
 * Date range filter values - used in dateRange filter type
 * Supports ISO string, YYYY-MM-DD, or timestamp formats
 *
 * @example
 * const range: DateRangeFilter = {
 *   startDate: '2024-01-01',
 *   endDate: '2024-12-31'
 * };
 */
export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
}

/**
 * Number range filter values - used in numberRange filter type
 *
 * @example
 * const range: NumberRangeFilter = {
 *   min: 0,
 *   max: 10000
 * };
 */
export interface NumberRangeFilter {
  min?: number;
  max?: number;
}

/**
 * Generic filter values map
 * Flexible type for passing filter values to APIs/hooks
 *
 * @example
 * const filters: FilterValues = {
 *   accountId: 'acc-123',
 *   dateRange: { startDate: '2024-01-01', endDate: '2024-12-31' },
 *   status: ['active', 'pending']
 * };
 */
export type FilterValues = Record<string, any>;

/**
 * Pagination with metadata response from API
 * Standard format for paginated API responses
 *
 * @template T - Type of items in the paginated list
 *
 * @example
 * const response: PaginatedResponse<Transaction> = {
 *   data: transactions,
 *   total: 500,
 *   page: 1,
 *   limit: 50,
 *   totalPages: 10,
 *   hasMore: true
 * };
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  hasMore?: boolean;
  /**
   * Canonical `meta` shape (see `common.types` `PaginatedResponse` /
   * `PaginationMeta`). New code should read `meta`; this field is populated
   * by `normalizePaginatedResponse` for forward compatibility.
   */
  meta?: { total: number; page: number; limit: number; pages: number };
}

/**
 * Normalize either paginated shape (legacy flat `total/page/limit` in this
 * file, or canonical `{ data, meta }` in `common.types`) to the canonical
 * `{ data, meta }` form. Single place to handle the dual-contract drift.
 */
export function normalizePaginatedResponse<T>(
  response: PaginatedResponse<T> | import('./common.types').PaginatedResponse<T>,
): import('./common.types').PaginatedResponse<T> {
  if ('meta' in response && response.meta) {
    return response as import('./common.types').PaginatedResponse<T>;
  }
  const legacy = response as PaginatedResponse<T>;
  const page = legacy.page ?? 1;
  const limit = legacy.limit ?? legacy.data.length;
  return {
    data: legacy.data,
    meta: {
      total: legacy.total,
      page,
      limit,
      pages: legacy.totalPages ?? (limit > 0 ? Math.max(1, Math.ceil(legacy.total / limit)) : 1),
    },
  };
}

// ==================== Export Types & Configurations ====================

/**
 * Export filter values to narrow down exported data
 * Used when exporting entities with specific filters applied
 *
 * @example
 * const filters: ExportFilters = {
 *   startDate: '2024-01-01',
 *   endDate: '2024-12-31',
 *   categoryIds: ['food', 'transport'],
 *   type: 'expense'
 * };
 */
export interface ExportFilters {
  startDate?: string;
  endDate?: string;
  categoryIds?: string[];
  tagIds?: string[];
  accountIds?: string[];
  type?: string;
  status?: string;
}

/**
 * Extended export options with additional configurations
 * Extends ExportOptions from common.types with API-specific options
 *
 * @example
 * const options: ExportExtendedOptions = {
 *   format: 'excel',
 *   startDate: '2024-01-01',
 *   endDate: '2024-12-31',
 *   includeCharts: true,
 *   includeAnalytics: true,
 *   fileName: 'transactions-2024'
 * };
 */
export interface ExportExtendedOptions {
  format?: 'csv' | 'excel' | 'pdf' | 'json';
  startDate?: string;
  endDate?: string;
  includeCharts?: boolean;
  includeAnalytics?: boolean;
  includeCategories?: boolean;
  includeAccounts?: boolean;
  fileName?: string;
  dateFormat?: string;
  numberFormat?: string;
}

/**
 * Export request payload sent to API
 */
export interface ExportRequest {
  entityType: string;
  format: 'csv' | 'excel' | 'pdf' | 'json';
  filters?: ExportFilters;
  options?: ExportExtendedOptions;
}

/**
 * Export response from API containing download URL or file data
 */
export interface ExportResponse {
  success: boolean;
  downloadUrl?: string;
  fileName?: string;
  message?: string;
  size?: number;
  createdAt?: string;
}

// ==================== Chat & Message Types ====================

/**
 * File information attached to chat messages
 * Consolidates file metadata for AI context and processing
 *
 * @example
 * const file: FileInfo = {
 *   fileName: 'statement.pdf',
 *   name: 'statement',
 *   size: 2048576,
 *   type: 'application/pdf',
 *   filePath: '/uploads/abc123.pdf'
 * };
 */
export interface FileInfo {
  fileName: string;
  name: string;
  size: number;
  type: string;
  filePath?: string;
  uploadedAt?: string;
  downloadUrl?: string;
}

/**
 * Chat message object used in AI chatbot conversations
 * Supports user messages, AI responses, and actionable data
 *
 * @example
 * const message: Message = {
 *   role: 'user',
 *   content: 'Add a $50 coffee expense',
 *   timestamp: new Date(),
 *   action: 'confirm_transaction',
 *   extractedData: { amount: 50, description: 'Coffee' }
 * };
 */
export interface Message {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  action?: 'confirm_transaction' | 'cancel_extraction' | string;
  extractedData?: Record<string, any>;
  fileInfo?: FileInfo;
  requestId?: string;
  responseId?: string;
  citations?: Citation[];
  transactionCard?: {
    transactionId: string;
    title: string;
    subtitle?: string;
    amount: number;
    currency: string;
    status?: string;
    scope?: string;
  };
}

/**
 * Citation reference from message to source transaction
 * Used to trace AI responses back to source data
 */
export interface Citation {
  index: number;
  transactionId: string;
  transactionDetails?: TransactionDetails;
  confidence?: number;
}

/**
 * Transaction details referenced in chat citations
 */
export interface TransactionDetails {
  id: string;
  date: string;
  description: string;
  amount: number;
  category?: string;
  type: 'income' | 'expense';
}

/**
 * Chat action that can be taken from a message
 * Supports transaction operations and other AI-driven actions
 */
export interface ChatAction {
  type: 'create_transaction' | 'confirm_transaction' | 'cancel' | string;
  data?: {
    amount?: number;
    description?: string;
    category?: string;
    [key: string]: any;
  };
}

/**
 * Suggestion for quick actions or common queries
 * Displayed as quick action buttons in chat UI
 *
 * @example
 * const suggestion: Suggestion = {
 *   id: 'add-expense',
 *   type: 'action',
 *   data: { title: 'Add an expense', prompt: 'I spent $...' },
 *   score: 0.95
 * };
 */
export interface Suggestion {
  id: string;
  type: string;
  data: Record<string, any>;
  score: number;
}

/**
 * Chat suggestion (alias for common use)
 */
export interface ChatSuggestion {
  id?: string;
  text: string;
  category?: string;
  prompt?: string;
  icon?: string;
}

/**
 * Streaming chat response from AI API
 * Contains real-time message data and metadata
 */
export interface StreamingChatResponse {
  content: string;
  action?: ChatAction;
  citations?: Citation[];
  suggestions?: ChatSuggestion[];
}

/**
 * Chat conversation context
 * Tracks conversation history and metadata
 */
export interface ChatConversation {
  id: string;
  userId: string;
  title?: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}

// ==================== Service Response Helpers ====================

/**
 * Generic error response from API
 * Extended error details for debugging and user feedback
 *
 * @example
 * const error: ErrorResponse = {
 *   statusCode: 400,
 *   message: 'Invalid request',
 *   error: 'INVALID_AMOUNT',
 *   details: { field: 'amount', reason: 'must be positive' }
 * };
 */
export interface ErrorResponseDetailed extends ErrorResponse {
  code?: string;
  timestamp?: string;
  path?: string;
  details?: Record<string, any>;
}

/**
 * Generic success response wrapper
 * Standard format for API responses
 *
 * @template T - Type of data being returned
 *
 * @example
 * const response: SuccessResponse<Transaction> = {
 *   data: transaction,
 *   message: 'Transaction created',
 *   statusCode: 201
 * };
 */
export interface SuccessResponse<T = any> {
  data: T;
  message?: string;
  statusCode: number;
  timestamp?: string;
}

/**
 * Generic response wrapper that can be either success or error
 * Used for result-based error handling patterns
 *
 * @template T - Type of data in success case
 * @template E - Type of error in error case
 */
export type ApiResponse<T = any, E extends ErrorResponse = ErrorResponse> =
  { success: true; data: T; statusCode: number } | { success: false; error: E; statusCode: number };

/**
 * Async operation result wrapper
 * Allows distinguishing between different types of failures
 *
 * @template T - Type of data in success case
 */
export type OperationResult<T = any> =
  { ok: true; data: T } | { ok: false; error: Error; message: string };

/**
 * Request/response metadata for API calls
 * Used for debugging, logging, and analytics
 */
export interface ApiMetadata {
  requestId?: string;
  responseTime?: number;
  timestamp?: string;
  endpoint?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  statusCode?: number;
  retryCount?: number;
  cacheHit?: boolean;
}

/**
 * API call options with metadata
 */
export interface ApiCallOptions {
  timeout?: number;
  retries?: number;
  cacheKey?: string;
  cacheDuration?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  metadata?: Partial<ApiMetadata>;
}

/**
 * Service method return type with metadata
 * Useful for tracking performance and debugging
 *
 * @template T - Type of data returned
 *
 * @example
 * const result: ServiceResult<User> = {
 *   data: user,
 *   meta: {
 *     requestId: 'req-123',
 *     responseTime: 145,
 *     statusCode: 200
 *   }
 * };
 */
export interface ServiceResult<T = any> {
  data: T;
  meta?: ApiMetadata;
}
