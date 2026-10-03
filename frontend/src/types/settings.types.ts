/**
 * Consolidated Settings & Subscription Types
 * Central hub for subscription, preferences, and API token types
 *
 * This file consolidates types from:
 * - subscription-config.ts (tier definitions, feature flags, addon types)
 * - subscriptionStore.ts (SubscriptionData, UsageStats)
 * - preferencesStore.ts (UserPreferences, CurrencyInfo)
 * - useApiTokens.ts (API token DTOs)
 * - shared types (Notification, NotificationType)
 */

// ============================================================================
// SUBSCRIPTION TIER & FEATURE TYPES
// ============================================================================

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise',
}

export enum FeatureFlag {
  // Core Financial Features
  BASIC_TRANSACTIONS = 'BASIC_TRANSACTIONS',
  UNLIMITED_TRANSACTIONS = 'UNLIMITED_TRANSACTIONS',
  RECURRING_TRANSACTIONS = 'RECURRING_TRANSACTIONS',
  TRANSACTION_ATTACHMENTS = 'TRANSACTION_ATTACHMENTS',
  TRANSACTION_TAGS = 'TRANSACTION_TAGS',
  BULK_OPERATIONS = 'BULK_OPERATIONS',
  ADVANCED_SEARCH = 'ADVANCED_SEARCH',
  TRANSACTION_SPLITS = 'TRANSACTION_SPLITS',

  // Account Management
  MULTIPLE_ACCOUNTS = 'MULTIPLE_ACCOUNTS',
  UNLIMITED_ACCOUNTS = 'UNLIMITED_ACCOUNTS',
  ACCOUNT_RECONCILIATION = 'ACCOUNT_RECONCILIATION',
  MULTI_CURRENCY = 'MULTI_CURRENCY',
  INVESTMENT_TRACKING = 'INVESTMENT_TRACKING',
  PORTFOLIO_ANALYTICS = 'PORTFOLIO_ANALYTICS',

  // Budget & Planning
  BASIC_BUDGETS = 'BASIC_BUDGETS',
  UNLIMITED_BUDGETS = 'UNLIMITED_BUDGETS',
  BUDGET_TEMPLATES = 'BUDGET_TEMPLATES',
  BUDGET_ROLLOVER = 'BUDGET_ROLLOVER',
  EXPENSE_FORECASTING = 'EXPENSE_FORECASTING',
  SAVINGS_GOALS = 'SAVINGS_GOALS',
  FINANCIAL_GOALS = 'FINANCIAL_GOALS',

  // Categories & Organization
  CUSTOM_CATEGORIES = 'CUSTOM_CATEGORIES',
  UNLIMITED_CATEGORIES = 'UNLIMITED_CATEGORIES',
  CATEGORY_GROUPS = 'CATEGORY_GROUPS',
  CATEGORY_RULES = 'CATEGORY_RULES',

  // Reporting & Analytics
  BASIC_REPORTS = 'BASIC_REPORTS',
  ADVANCED_REPORTS = 'ADVANCED_REPORTS',
  CUSTOM_REPORTS = 'CUSTOM_REPORTS',
  EXPORT_DATA = 'EXPORT_DATA',
  EXPORT_FORMATS = 'EXPORT_FORMATS',
  SCHEDULED_REPORTS = 'SCHEDULED_REPORTS',
  REPORT_SHARING = 'REPORT_SHARING',
  DASHBOARD = 'DASHBOARD',
  ANALYTICS_DASHBOARD = 'ANALYTICS_DASHBOARD',
  INSIGHTS_AI = 'INSIGHTS_AI',
  PREDICTIVE_ANALYTICS = 'PREDICTIVE_ANALYTICS',
  ADVANCED_ANALYTICS = 'ADVANCED_ANALYTICS',

  // Automation & AI
  AUTO_CATEGORIZATION = 'AUTO_CATEGORIZATION',
  SMART_RULES = 'SMART_RULES',
  AI_INSIGHTS = 'AI_INSIGHTS',
  AI_RECOMMENDATIONS = 'AI_RECOMMENDATIONS',
  ANOMALY_DETECTION = 'ANOMALY_DETECTION',
  AI_ASSISTANT = 'AI_ASSISTANT',

  // Collaboration & Sharing
  MULTI_USER = 'MULTI_USER',
  UNLIMITED_USERS = 'UNLIMITED_USERS',
  ROLE_BASED_ACCESS = 'ROLE_BASED_ACCESS',
  AUDIT_LOGS = 'AUDIT_LOGS',
  ACTIVITY_TRACKING = 'ACTIVITY_TRACKING',

  // Import & Export
  BANK_IMPORT = 'BANK_IMPORT',
  AUTO_IMPORT = 'AUTO_IMPORT',
  BULK_IMPORT = 'BULK_IMPORT',
  API_ACCESS = 'API_ACCESS',
  WEBHOOK_INTEGRATION = 'WEBHOOK_INTEGRATION',

  // Security & Compliance
  TWO_FACTOR_AUTH = 'TWO_FACTOR_AUTH',
  ADVANCED_ENCRYPTION = 'ADVANCED_ENCRYPTION',
  COMPLIANCE_REPORTS = 'COMPLIANCE_REPORTS',
  DATA_RETENTION_POLICIES = 'DATA_RETENTION_POLICIES',

  // Support & Service
  EMAIL_SUPPORT = 'EMAIL_SUPPORT',
  PRIORITY_SUPPORT = 'PRIORITY_SUPPORT',
  PHONE_SUPPORT = 'PHONE_SUPPORT',
  DEDICATED_ACCOUNT_MANAGER = 'DEDICATED_ACCOUNT_MANAGER',
  SLA_GUARANTEE = 'SLA_GUARANTEE',

  // Storage & Data
  EXTENDED_STORAGE = 'EXTENDED_STORAGE',
  UNLIMITED_STORAGE = 'UNLIMITED_STORAGE',
  DOCUMENT_STORAGE = 'DOCUMENT_STORAGE',

  // Advanced Features
  WHITE_LABEL = 'WHITE_LABEL',
  CUSTOM_BRANDING = 'CUSTOM_BRANDING',
  API_RATE_LIMITS = 'API_RATE_LIMITS',
  CUSTOM_INTEGRATIONS = 'CUSTOM_INTEGRATIONS',
  ADMIN_PANEL = 'ADMIN_PANEL',
  GROUPS = 'GROUPS',
  LEND_BORROW = 'LEND_BORROW',
  INVESTMENTS = 'INVESTMENTS',
}

export enum AddonType {
  EXTRA_STORAGE = 'EXTRA_STORAGE',
  EXTRA_TRANSACTIONS = 'EXTRA_TRANSACTIONS',
  EXTRA_API_CALLS = 'EXTRA_API_CALLS',
  EXTRA_USERS = 'EXTRA_USERS',
  EXTRA_REPORTS = 'EXTRA_REPORTS',
  PRIORITY_SUPPORT = 'PRIORITY_SUPPORT',
  CUSTOM_FEATURE = 'CUSTOM_FEATURE',
}

// ============================================================================
// TIER LIMITS & ADDON EFFECTS
// ============================================================================

export interface TierLimits {
  maxTransactionsPerMonth: number | null;
  maxTransactionsTotal: number | null;
  maxAccounts: number | null;
  maxBankConnections: number | null;
  maxBudgets: number | null;
  maxCategories: number | null;
  maxCategoryGroups: number | null;
  maxUsers: number;
  maxInvestmentAccounts: number | null;
  maxPortfolios: number | null;
  maxReportsPerMonth: number | null;
  maxScheduledReports: number | null;
  maxExportsPerMonth: number | null;
  maxApiCallsPerMonth: number | null;
  maxWebhooks: number | null;
  maxStorageGB: number;
  maxAttachmentSizeMB: number;
  dataRetentionMonths: number | null;
  maxAnalyticsViews: number | null;
  maxCustomDashboards: number | null;
}

export interface AddonEffect {
  type: AddonType;
  bonuses: Partial<TierLimits>;
}

// ============================================================================
// SUBSCRIPTION DATA & USAGE
// ============================================================================

export interface SubscriptionData {
  tier: SubscriptionTier;
  status: 'active' | 'expired' | 'trialing' | 'canceled' | 'past_due';
  startDate: string;
  endDate?: string;
  trialEndsAt?: string;
  features: string[];
  limits: TierLimits;
  activeAddons: AddonType[];
  billingCycle?: 'monthly' | 'yearly';
  price?: number;
}

export interface UsageStats {
  transactionsCount: number;
  accountsCount: number;
  categoriesCount: number;
  budgetsCount: number;
  reportsCount: number;
  apiCallsCount: number;
  storageUsedGB: number;
}

// ============================================================================
// USER PREFERENCES & CURRENCY
// ============================================================================

export interface UserPreferences {
  currency: string;
  locale: string;
  dateFormat: string;
  theme: 'light' | 'dark' | 'auto';
  language: string;
}

export interface CurrencyInfo {
  code: string;
  symbol: string;
  locale: string;
  name: string;
}

// ============================================================================
// API TOKEN TYPES
// ============================================================================

export interface ApiToken {
  id: string;
  name: string;
  /** First characters of the token; the full value is only shown once, on create. */
  tokenPrefix?: string;
  scopes: string[];
  expiresAt: string | null;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CreateTokenDto {
  name: string;
  scopes: string[];
  expiresAt?: string;
}

export interface UpdateTokenDto {
  name?: string;
  scopes?: string[];
  expiresAt?: string;
  isActive?: boolean;
}

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================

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
