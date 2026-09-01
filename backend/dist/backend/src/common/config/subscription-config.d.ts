export declare enum SubscriptionTier {
    FREE = "free",
    BASIC = "basic",
    PREMIUM = "premium",
    ENTERPRISE = "enterprise"
}
export declare const TIER_HIERARCHY: Record<SubscriptionTier, number>;
export declare enum FeatureFlag {
    BASIC_TRANSACTIONS = "BASIC_TRANSACTIONS",
    UNLIMITED_TRANSACTIONS = "UNLIMITED_TRANSACTIONS",
    RECURRING_TRANSACTIONS = "RECURRING_TRANSACTIONS",
    TRANSACTION_ATTACHMENTS = "TRANSACTION_ATTACHMENTS",
    TRANSACTION_TAGS = "TRANSACTION_TAGS",
    BULK_OPERATIONS = "BULK_OPERATIONS",
    ADVANCED_SEARCH = "ADVANCED_SEARCH",
    TRANSACTION_SPLITS = "TRANSACTION_SPLITS",
    MULTIPLE_ACCOUNTS = "MULTIPLE_ACCOUNTS",
    UNLIMITED_ACCOUNTS = "UNLIMITED_ACCOUNTS",
    ACCOUNT_RECONCILIATION = "ACCOUNT_RECONCILIATION",
    MULTI_CURRENCY = "MULTI_CURRENCY",
    INVESTMENT_TRACKING = "INVESTMENT_TRACKING",
    PORTFOLIO_ANALYTICS = "PORTFOLIO_ANALYTICS",
    BASIC_BUDGETS = "BASIC_BUDGETS",
    UNLIMITED_BUDGETS = "UNLIMITED_BUDGETS",
    BUDGET_TEMPLATES = "BUDGET_TEMPLATES",
    BUDGET_ROLLOVER = "BUDGET_ROLLOVER",
    EXPENSE_FORECASTING = "EXPENSE_FORECASTING",
    SAVINGS_GOALS = "SAVINGS_GOALS",
    FINANCIAL_GOALS = "FINANCIAL_GOALS",
    CUSTOM_CATEGORIES = "CUSTOM_CATEGORIES",
    UNLIMITED_CATEGORIES = "UNLIMITED_CATEGORIES",
    CATEGORY_GROUPS = "CATEGORY_GROUPS",
    CATEGORY_RULES = "CATEGORY_RULES",
    BASIC_REPORTS = "BASIC_REPORTS",
    ADVANCED_REPORTS = "ADVANCED_REPORTS",
    CUSTOM_REPORTS = "CUSTOM_REPORTS",
    EXPORT_DATA = "EXPORT_DATA",
    EXPORT_FORMATS = "EXPORT_FORMATS",
    SCHEDULED_REPORTS = "SCHEDULED_REPORTS",
    REPORT_SHARING = "REPORT_SHARING",
    DASHBOARD = "DASHBOARD",
    ANALYTICS_DASHBOARD = "ANALYTICS_DASHBOARD",
    INSIGHTS_AI = "INSIGHTS_AI",
    PREDICTIVE_ANALYTICS = "PREDICTIVE_ANALYTICS",
    ADVANCED_ANALYTICS = "ADVANCED_ANALYTICS",
    AUTO_CATEGORIZATION = "AUTO_CATEGORIZATION",
    SMART_RULES = "SMART_RULES",
    AI_INSIGHTS = "AI_INSIGHTS",
    AI_RECOMMENDATIONS = "AI_RECOMMENDATIONS",
    ANOMALY_DETECTION = "ANOMALY_DETECTION",
    AI_ASSISTANT = "AI_ASSISTANT",
    MULTI_USER = "MULTI_USER",
    UNLIMITED_USERS = "UNLIMITED_USERS",
    ROLE_BASED_ACCESS = "ROLE_BASED_ACCESS",
    AUDIT_LOGS = "AUDIT_LOGS",
    ACTIVITY_TRACKING = "ACTIVITY_TRACKING",
    BANK_IMPORT = "BANK_IMPORT",
    AUTO_IMPORT = "AUTO_IMPORT",
    BULK_IMPORT = "BULK_IMPORT",
    API_ACCESS = "API_ACCESS",
    WEBHOOK_INTEGRATION = "WEBHOOK_INTEGRATION",
    TWO_FACTOR_AUTH = "TWO_FACTOR_AUTH",
    ADVANCED_ENCRYPTION = "ADVANCED_ENCRYPTION",
    COMPLIANCE_REPORTS = "COMPLIANCE_REPORTS",
    DATA_RETENTION_POLICIES = "DATA_RETENTION_POLICIES",
    EMAIL_SUPPORT = "EMAIL_SUPPORT",
    PRIORITY_SUPPORT = "PRIORITY_SUPPORT",
    PHONE_SUPPORT = "PHONE_SUPPORT",
    DEDICATED_ACCOUNT_MANAGER = "DEDICATED_ACCOUNT_MANAGER",
    SLA_GUARANTEE = "SLA_GUARANTEE",
    EXTENDED_STORAGE = "EXTENDED_STORAGE",
    UNLIMITED_STORAGE = "UNLIMITED_STORAGE",
    DOCUMENT_STORAGE = "DOCUMENT_STORAGE",
    WHITE_LABEL = "WHITE_LABEL",
    CUSTOM_BRANDING = "CUSTOM_BRANDING",
    API_RATE_LIMITS = "API_RATE_LIMITS",
    CUSTOM_INTEGRATIONS = "CUSTOM_INTEGRATIONS",
    ADMIN_PANEL = "ADMIN_PANEL",
    GROUPS = "GROUPS",
    LEND_BORROW = "LEND_BORROW",
    INVESTMENTS = "INVESTMENTS",
    ACCOUNT_DELETION = "ACCOUNT_DELETION",
    DATA_EXPORT = "DATA_EXPORT",
    BATCH_OPERATIONS = "BATCH_OPERATIONS"
}
export declare enum AddonType {
    EXTRA_STORAGE = "EXTRA_STORAGE",
    EXTRA_TRANSACTIONS = "EXTRA_TRANSACTIONS",
    EXTRA_API_CALLS = "EXTRA_API_CALLS",
    EXTRA_USERS = "EXTRA_USERS",
    EXTRA_REPORTS = "EXTRA_REPORTS",
    PRIORITY_SUPPORT = "PRIORITY_SUPPORT",
    CUSTOM_FEATURE = "CUSTOM_FEATURE"
}
export interface TierLimits {
    maxTransactionsPerMonth: number;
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
export declare const TIER_LIMITS: Record<SubscriptionTier, TierLimits>;
export declare const FEATURE_ACCESS: Record<FeatureFlag, SubscriptionTier[]>;
export interface AddonEffect {
    type: AddonType;
    bonuses: Partial<TierLimits>;
}
export declare const ADDON_EFFECTS: Record<AddonType, AddonEffect>;
export declare function hasFeatureAccess(tier: SubscriptionTier, feature: FeatureFlag): boolean;
export declare function getRequiredTier(feature: FeatureFlag): SubscriptionTier | null;
export declare function getTierFeatures(tier: SubscriptionTier): FeatureFlag[];
export declare function getTierLimits(tier: SubscriptionTier): TierLimits;
export declare function calculateEffectiveLimits(baseTier: SubscriptionTier, activeAddons: AddonType[]): TierLimits;
export declare function isLimitExceeded(currentUsage: number, limit: number | null): boolean;
export declare function isTierHigherOrEqual(tierA: SubscriptionTier, tierB: SubscriptionTier): boolean;
export declare function getNextTier(currentTier: SubscriptionTier): SubscriptionTier | null;
export declare function getUpgradeFeatures(currentTier: SubscriptionTier, targetTier: SubscriptionTier): FeatureFlag[];
