/**
 * FRONTEND COPY of subscription configuration
 * This MUST be kept in sync with backend/src/common/config/subscription-config.ts
 *
 * NOTE: In a production app, consider:
 * - Sharing this via a shared package (@your-app/shared-config)
 * - Or generating frontend types from backend schemas
 */

// ============================================================================
// TIER DEFINITIONS
// ============================================================================

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise',
}

export const TIER_HIERARCHY: Record<SubscriptionTier, number> = {
  [SubscriptionTier.FREE]: 0,
  [SubscriptionTier.BASIC]: 1,
  [SubscriptionTier.PREMIUM]: 2,
  [SubscriptionTier.ENTERPRISE]: 3,
};

// ============================================================================
// FEATURE FLAGS
// ============================================================================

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

// ============================================================================
// ADDON TYPES
// ============================================================================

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
// TIER LIMITS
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

export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  [SubscriptionTier.FREE]: {
    maxTransactionsPerMonth: 50,
    maxTransactionsTotal: 500,
    maxAccounts: 2,
    maxBankConnections: 0,
    maxBudgets: 3,
    maxCategories: 20,
    maxCategoryGroups: 3,
    maxUsers: 1,
    maxInvestmentAccounts: 0,
    maxPortfolios: 0,
    maxReportsPerMonth: 5,
    maxScheduledReports: 0,
    maxExportsPerMonth: 2,
    maxApiCallsPerMonth: 0,
    maxWebhooks: 0,
    maxStorageGB: 0.1,
    maxAttachmentSizeMB: 1,
    dataRetentionMonths: 12,
    maxAnalyticsViews: 10,
    maxCustomDashboards: 0,
  },

  [SubscriptionTier.BASIC]: {
    maxTransactionsPerMonth: 500,
    maxTransactionsTotal: null,
    maxAccounts: 10,
    maxBankConnections: 3,
    maxBudgets: 10,
    maxCategories: 50,
    maxCategoryGroups: 10,
    maxUsers: 2,
    maxInvestmentAccounts: 2,
    maxPortfolios: 1,
    maxReportsPerMonth: 50,
    maxScheduledReports: 3,
    maxExportsPerMonth: 20,
    maxApiCallsPerMonth: 1000,
    maxWebhooks: 2,
    maxStorageGB: 5,
    maxAttachmentSizeMB: 5,
    dataRetentionMonths: 36,
    maxAnalyticsViews: 100,
    maxCustomDashboards: 2,
  },

  [SubscriptionTier.PREMIUM]: {
    maxTransactionsPerMonth: null,
    maxTransactionsTotal: null,
    maxAccounts: null,
    maxBankConnections: 10,
    maxBudgets: null,
    maxCategories: null,
    maxCategoryGroups: null,
    maxUsers: 5,
    maxInvestmentAccounts: 10,
    maxPortfolios: 5,
    maxReportsPerMonth: null,
    maxScheduledReports: 10,
    maxExportsPerMonth: null,
    maxApiCallsPerMonth: 10000,
    maxWebhooks: 10,
    maxStorageGB: 50,
    maxAttachmentSizeMB: 20,
    dataRetentionMonths: null,
    maxAnalyticsViews: null,
    maxCustomDashboards: 10,
  },

  [SubscriptionTier.ENTERPRISE]: {
    maxTransactionsPerMonth: null,
    maxTransactionsTotal: null,
    maxAccounts: null,
    maxBankConnections: null,
    maxBudgets: null,
    maxCategories: null,
    maxCategoryGroups: null,
    maxUsers: null,
    maxInvestmentAccounts: null,
    maxPortfolios: null,
    maxReportsPerMonth: null,
    maxScheduledReports: null,
    maxExportsPerMonth: null,
    maxApiCallsPerMonth: null,
    maxWebhooks: null,
    maxStorageGB: 500,
    maxAttachmentSizeMB: 100,
    dataRetentionMonths: null,
    maxAnalyticsViews: null,
    maxCustomDashboards: null,
  },
};

// ============================================================================
// FEATURE ACCESS MATRIX
// ============================================================================

export const FEATURE_ACCESS: Record<FeatureFlag, SubscriptionTier[]> = {
  [FeatureFlag.BASIC_TRANSACTIONS]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_TRANSACTIONS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.RECURRING_TRANSACTIONS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.TRANSACTION_ATTACHMENTS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.TRANSACTION_TAGS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.BULK_OPERATIONS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ADVANCED_SEARCH]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.TRANSACTION_SPLITS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.MULTIPLE_ACCOUNTS]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_ACCOUNTS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ACCOUNT_RECONCILIATION]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.MULTI_CURRENCY]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.INVESTMENT_TRACKING]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.PORTFOLIO_ANALYTICS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.BASIC_BUDGETS]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_BUDGETS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.BUDGET_TEMPLATES]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.BUDGET_ROLLOVER]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.EXPENSE_FORECASTING]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.SAVINGS_GOALS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.FINANCIAL_GOALS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.CUSTOM_CATEGORIES]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_CATEGORIES]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.CATEGORY_GROUPS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.CATEGORY_RULES]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.BASIC_REPORTS]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.ADVANCED_REPORTS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.CUSTOM_REPORTS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.EXPORT_DATA]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.EXPORT_FORMATS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.SCHEDULED_REPORTS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.REPORT_SHARING]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.DASHBOARD]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.ANALYTICS_DASHBOARD]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.INSIGHTS_AI]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.PREDICTIVE_ANALYTICS]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ADVANCED_ANALYTICS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.AUTO_CATEGORIZATION]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.SMART_RULES]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.AI_INSIGHTS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.AI_RECOMMENDATIONS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ANOMALY_DETECTION]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.AI_ASSISTANT]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.MULTI_USER]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_USERS]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ROLE_BASED_ACCESS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.AUDIT_LOGS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ACTIVITY_TRACKING]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],

  [FeatureFlag.BANK_IMPORT]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.AUTO_IMPORT]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.BULK_IMPORT]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.API_ACCESS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.WEBHOOK_INTEGRATION]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],

  [FeatureFlag.TWO_FACTOR_AUTH]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.ADVANCED_ENCRYPTION]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.COMPLIANCE_REPORTS]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.DATA_RETENTION_POLICIES]: [SubscriptionTier.ENTERPRISE],

  [FeatureFlag.EMAIL_SUPPORT]: [
    SubscriptionTier.FREE,
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.PRIORITY_SUPPORT]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.PHONE_SUPPORT]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.DEDICATED_ACCOUNT_MANAGER]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.SLA_GUARANTEE]: [SubscriptionTier.ENTERPRISE],

  [FeatureFlag.EXTENDED_STORAGE]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.UNLIMITED_STORAGE]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.DOCUMENT_STORAGE]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],

  [FeatureFlag.WHITE_LABEL]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.CUSTOM_BRANDING]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.API_RATE_LIMITS]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.CUSTOM_INTEGRATIONS]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.ADMIN_PANEL]: [SubscriptionTier.ENTERPRISE],
  [FeatureFlag.GROUPS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
  [FeatureFlag.LEND_BORROW]: [
    SubscriptionTier.BASIC,
    SubscriptionTier.PREMIUM,
    SubscriptionTier.ENTERPRISE,
  ],
  [FeatureFlag.INVESTMENTS]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
};

// ============================================================================
// ADDON EFFECTS
// ============================================================================

export interface AddonEffect {
  type: AddonType;
  bonuses: Partial<TierLimits>;
}

export const ADDON_EFFECTS: Record<AddonType, AddonEffect> = {
  [AddonType.EXTRA_STORAGE]: {
    type: AddonType.EXTRA_STORAGE,
    bonuses: { maxStorageGB: 10 },
  },
  [AddonType.EXTRA_TRANSACTIONS]: {
    type: AddonType.EXTRA_TRANSACTIONS,
    bonuses: { maxTransactionsPerMonth: 1000 },
  },
  [AddonType.EXTRA_API_CALLS]: {
    type: AddonType.EXTRA_API_CALLS,
    bonuses: { maxApiCallsPerMonth: 5000 },
  },
  [AddonType.EXTRA_USERS]: {
    type: AddonType.EXTRA_USERS,
    bonuses: { maxUsers: 5 },
  },
  [AddonType.EXTRA_REPORTS]: {
    type: AddonType.EXTRA_REPORTS,
    bonuses: { maxReportsPerMonth: 100, maxScheduledReports: 5 },
  },
  [AddonType.PRIORITY_SUPPORT]: {
    type: AddonType.PRIORITY_SUPPORT,
    bonuses: {},
  },
  [AddonType.CUSTOM_FEATURE]: {
    type: AddonType.CUSTOM_FEATURE,
    bonuses: {},
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function hasFeatureAccess(tier: SubscriptionTier, feature: FeatureFlag): boolean {
  return FEATURE_ACCESS[feature]?.includes(tier) ?? false;
}

export function getRequiredTier(feature: FeatureFlag): SubscriptionTier | null {
  const allowedTiers = FEATURE_ACCESS[feature];
  if (!allowedTiers || allowedTiers.length === 0) return null;

  const sortedTiers = [...allowedTiers].sort((a, b) => TIER_HIERARCHY[a] - TIER_HIERARCHY[b]);
  return sortedTiers[0];
}

export function getTierFeatures(tier: SubscriptionTier): FeatureFlag[] {
  return Object.entries(FEATURE_ACCESS)
    .filter(([_, tiers]) => tiers.includes(tier))
    .map(([feature]) => feature as FeatureFlag);
}

export function getTierLimits(tier: SubscriptionTier): TierLimits {
  return TIER_LIMITS[tier];
}

export function calculateEffectiveLimits(
  baseTier: SubscriptionTier,
  activeAddons: AddonType[],
): TierLimits {
  const baseLimits = { ...TIER_LIMITS[baseTier] };

  for (const addonType of activeAddons) {
    const addon = ADDON_EFFECTS[addonType];
    if (!addon) continue;

    Object.entries(addon.bonuses).forEach(([key, value]) => {
      const limitKey = key as keyof TierLimits;
      const currentValue = baseLimits[limitKey];

      if (currentValue === null) return;

      if (typeof currentValue === 'number' && typeof value === 'number') {
        (baseLimits[limitKey] as number) = currentValue + value;
      }
    });
  }

  return baseLimits;
}

export function isLimitExceeded(currentUsage: number, limit: number | null): boolean {
  if (limit === null) return false;
  return currentUsage >= limit;
}

export function isTierHigherOrEqual(tierA: SubscriptionTier, tierB: SubscriptionTier): boolean {
  return TIER_HIERARCHY[tierA] >= TIER_HIERARCHY[tierB];
}

export function getNextTier(currentTier: SubscriptionTier): SubscriptionTier | null {
  const currentLevel = TIER_HIERARCHY[currentTier];
  const nextTier = Object.entries(TIER_HIERARCHY).find(([_, level]) => level === currentLevel + 1);
  return nextTier ? (nextTier[0] as SubscriptionTier) : null;
}

export function getUpgradeFeatures(
  currentTier: SubscriptionTier,
  targetTier: SubscriptionTier,
): FeatureFlag[] {
  const currentFeatures = new Set(getTierFeatures(currentTier));
  const targetFeatures = getTierFeatures(targetTier);
  return targetFeatures.filter((feature) => !currentFeatures.has(feature));
}
