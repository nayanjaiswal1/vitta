"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADDON_EFFECTS = exports.FEATURE_ACCESS = exports.TIER_LIMITS = exports.AddonType = exports.FeatureFlag = exports.TIER_HIERARCHY = exports.SubscriptionTier = void 0;
exports.hasFeatureAccess = hasFeatureAccess;
exports.getRequiredTier = getRequiredTier;
exports.getTierFeatures = getTierFeatures;
exports.getTierLimits = getTierLimits;
exports.calculateEffectiveLimits = calculateEffectiveLimits;
exports.isLimitExceeded = isLimitExceeded;
exports.isTierHigherOrEqual = isTierHigherOrEqual;
exports.getNextTier = getNextTier;
exports.getUpgradeFeatures = getUpgradeFeatures;
var SubscriptionTier;
(function (SubscriptionTier) {
    SubscriptionTier["FREE"] = "free";
    SubscriptionTier["BASIC"] = "basic";
    SubscriptionTier["PREMIUM"] = "premium";
    SubscriptionTier["ENTERPRISE"] = "enterprise";
})(SubscriptionTier || (exports.SubscriptionTier = SubscriptionTier = {}));
exports.TIER_HIERARCHY = {
    [SubscriptionTier.FREE]: 0,
    [SubscriptionTier.BASIC]: 1,
    [SubscriptionTier.PREMIUM]: 2,
    [SubscriptionTier.ENTERPRISE]: 3,
};
var FeatureFlag;
(function (FeatureFlag) {
    FeatureFlag["BASIC_TRANSACTIONS"] = "BASIC_TRANSACTIONS";
    FeatureFlag["UNLIMITED_TRANSACTIONS"] = "UNLIMITED_TRANSACTIONS";
    FeatureFlag["RECURRING_TRANSACTIONS"] = "RECURRING_TRANSACTIONS";
    FeatureFlag["TRANSACTION_ATTACHMENTS"] = "TRANSACTION_ATTACHMENTS";
    FeatureFlag["TRANSACTION_TAGS"] = "TRANSACTION_TAGS";
    FeatureFlag["BULK_OPERATIONS"] = "BULK_OPERATIONS";
    FeatureFlag["ADVANCED_SEARCH"] = "ADVANCED_SEARCH";
    FeatureFlag["TRANSACTION_SPLITS"] = "TRANSACTION_SPLITS";
    FeatureFlag["MULTIPLE_ACCOUNTS"] = "MULTIPLE_ACCOUNTS";
    FeatureFlag["UNLIMITED_ACCOUNTS"] = "UNLIMITED_ACCOUNTS";
    FeatureFlag["ACCOUNT_RECONCILIATION"] = "ACCOUNT_RECONCILIATION";
    FeatureFlag["MULTI_CURRENCY"] = "MULTI_CURRENCY";
    FeatureFlag["INVESTMENT_TRACKING"] = "INVESTMENT_TRACKING";
    FeatureFlag["PORTFOLIO_ANALYTICS"] = "PORTFOLIO_ANALYTICS";
    FeatureFlag["BASIC_BUDGETS"] = "BASIC_BUDGETS";
    FeatureFlag["UNLIMITED_BUDGETS"] = "UNLIMITED_BUDGETS";
    FeatureFlag["BUDGET_TEMPLATES"] = "BUDGET_TEMPLATES";
    FeatureFlag["BUDGET_ROLLOVER"] = "BUDGET_ROLLOVER";
    FeatureFlag["EXPENSE_FORECASTING"] = "EXPENSE_FORECASTING";
    FeatureFlag["SAVINGS_GOALS"] = "SAVINGS_GOALS";
    FeatureFlag["FINANCIAL_GOALS"] = "FINANCIAL_GOALS";
    FeatureFlag["CUSTOM_CATEGORIES"] = "CUSTOM_CATEGORIES";
    FeatureFlag["UNLIMITED_CATEGORIES"] = "UNLIMITED_CATEGORIES";
    FeatureFlag["CATEGORY_GROUPS"] = "CATEGORY_GROUPS";
    FeatureFlag["CATEGORY_RULES"] = "CATEGORY_RULES";
    FeatureFlag["BASIC_REPORTS"] = "BASIC_REPORTS";
    FeatureFlag["ADVANCED_REPORTS"] = "ADVANCED_REPORTS";
    FeatureFlag["CUSTOM_REPORTS"] = "CUSTOM_REPORTS";
    FeatureFlag["EXPORT_DATA"] = "EXPORT_DATA";
    FeatureFlag["EXPORT_FORMATS"] = "EXPORT_FORMATS";
    FeatureFlag["SCHEDULED_REPORTS"] = "SCHEDULED_REPORTS";
    FeatureFlag["REPORT_SHARING"] = "REPORT_SHARING";
    FeatureFlag["DASHBOARD"] = "DASHBOARD";
    FeatureFlag["ANALYTICS_DASHBOARD"] = "ANALYTICS_DASHBOARD";
    FeatureFlag["INSIGHTS_AI"] = "INSIGHTS_AI";
    FeatureFlag["PREDICTIVE_ANALYTICS"] = "PREDICTIVE_ANALYTICS";
    FeatureFlag["ADVANCED_ANALYTICS"] = "ADVANCED_ANALYTICS";
    FeatureFlag["AUTO_CATEGORIZATION"] = "AUTO_CATEGORIZATION";
    FeatureFlag["SMART_RULES"] = "SMART_RULES";
    FeatureFlag["AI_INSIGHTS"] = "AI_INSIGHTS";
    FeatureFlag["AI_RECOMMENDATIONS"] = "AI_RECOMMENDATIONS";
    FeatureFlag["ANOMALY_DETECTION"] = "ANOMALY_DETECTION";
    FeatureFlag["AI_ASSISTANT"] = "AI_ASSISTANT";
    FeatureFlag["MULTI_USER"] = "MULTI_USER";
    FeatureFlag["UNLIMITED_USERS"] = "UNLIMITED_USERS";
    FeatureFlag["ROLE_BASED_ACCESS"] = "ROLE_BASED_ACCESS";
    FeatureFlag["AUDIT_LOGS"] = "AUDIT_LOGS";
    FeatureFlag["ACTIVITY_TRACKING"] = "ACTIVITY_TRACKING";
    FeatureFlag["BANK_IMPORT"] = "BANK_IMPORT";
    FeatureFlag["AUTO_IMPORT"] = "AUTO_IMPORT";
    FeatureFlag["BULK_IMPORT"] = "BULK_IMPORT";
    FeatureFlag["API_ACCESS"] = "API_ACCESS";
    FeatureFlag["WEBHOOK_INTEGRATION"] = "WEBHOOK_INTEGRATION";
    FeatureFlag["TWO_FACTOR_AUTH"] = "TWO_FACTOR_AUTH";
    FeatureFlag["ADVANCED_ENCRYPTION"] = "ADVANCED_ENCRYPTION";
    FeatureFlag["COMPLIANCE_REPORTS"] = "COMPLIANCE_REPORTS";
    FeatureFlag["DATA_RETENTION_POLICIES"] = "DATA_RETENTION_POLICIES";
    FeatureFlag["EMAIL_SUPPORT"] = "EMAIL_SUPPORT";
    FeatureFlag["PRIORITY_SUPPORT"] = "PRIORITY_SUPPORT";
    FeatureFlag["PHONE_SUPPORT"] = "PHONE_SUPPORT";
    FeatureFlag["DEDICATED_ACCOUNT_MANAGER"] = "DEDICATED_ACCOUNT_MANAGER";
    FeatureFlag["SLA_GUARANTEE"] = "SLA_GUARANTEE";
    FeatureFlag["EXTENDED_STORAGE"] = "EXTENDED_STORAGE";
    FeatureFlag["UNLIMITED_STORAGE"] = "UNLIMITED_STORAGE";
    FeatureFlag["DOCUMENT_STORAGE"] = "DOCUMENT_STORAGE";
    FeatureFlag["WHITE_LABEL"] = "WHITE_LABEL";
    FeatureFlag["CUSTOM_BRANDING"] = "CUSTOM_BRANDING";
    FeatureFlag["API_RATE_LIMITS"] = "API_RATE_LIMITS";
    FeatureFlag["CUSTOM_INTEGRATIONS"] = "CUSTOM_INTEGRATIONS";
    FeatureFlag["ADMIN_PANEL"] = "ADMIN_PANEL";
    FeatureFlag["GROUPS"] = "GROUPS";
    FeatureFlag["LEND_BORROW"] = "LEND_BORROW";
    FeatureFlag["INVESTMENTS"] = "INVESTMENTS";
    FeatureFlag["ACCOUNT_DELETION"] = "ACCOUNT_DELETION";
    FeatureFlag["DATA_EXPORT"] = "DATA_EXPORT";
    FeatureFlag["BATCH_OPERATIONS"] = "BATCH_OPERATIONS";
})(FeatureFlag || (exports.FeatureFlag = FeatureFlag = {}));
var AddonType;
(function (AddonType) {
    AddonType["EXTRA_STORAGE"] = "EXTRA_STORAGE";
    AddonType["EXTRA_TRANSACTIONS"] = "EXTRA_TRANSACTIONS";
    AddonType["EXTRA_API_CALLS"] = "EXTRA_API_CALLS";
    AddonType["EXTRA_USERS"] = "EXTRA_USERS";
    AddonType["EXTRA_REPORTS"] = "EXTRA_REPORTS";
    AddonType["PRIORITY_SUPPORT"] = "PRIORITY_SUPPORT";
    AddonType["CUSTOM_FEATURE"] = "CUSTOM_FEATURE";
})(AddonType || (exports.AddonType = AddonType = {}));
exports.TIER_LIMITS = {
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
exports.FEATURE_ACCESS = {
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
    [FeatureFlag.ACCOUNT_DELETION]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
    [FeatureFlag.DATA_EXPORT]: [SubscriptionTier.PREMIUM, SubscriptionTier.ENTERPRISE],
    [FeatureFlag.BATCH_OPERATIONS]: [SubscriptionTier.ENTERPRISE],
};
exports.ADDON_EFFECTS = {
    [AddonType.EXTRA_STORAGE]: {
        type: AddonType.EXTRA_STORAGE,
        bonuses: {
            maxStorageGB: 10,
        },
    },
    [AddonType.EXTRA_TRANSACTIONS]: {
        type: AddonType.EXTRA_TRANSACTIONS,
        bonuses: {
            maxTransactionsPerMonth: 1000,
        },
    },
    [AddonType.EXTRA_API_CALLS]: {
        type: AddonType.EXTRA_API_CALLS,
        bonuses: {
            maxApiCallsPerMonth: 5000,
        },
    },
    [AddonType.EXTRA_USERS]: {
        type: AddonType.EXTRA_USERS,
        bonuses: {
            maxUsers: 5,
        },
    },
    [AddonType.EXTRA_REPORTS]: {
        type: AddonType.EXTRA_REPORTS,
        bonuses: {
            maxReportsPerMonth: 100,
            maxScheduledReports: 5,
        },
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
function hasFeatureAccess(tier, feature) {
    return exports.FEATURE_ACCESS[feature]?.includes(tier) ?? false;
}
function getRequiredTier(feature) {
    const allowedTiers = exports.FEATURE_ACCESS[feature];
    if (!allowedTiers || allowedTiers.length === 0)
        return null;
    const sortedTiers = [...allowedTiers].sort((a, b) => exports.TIER_HIERARCHY[a] - exports.TIER_HIERARCHY[b]);
    return sortedTiers[0];
}
function getTierFeatures(tier) {
    return Object.entries(exports.FEATURE_ACCESS)
        .filter(([_, tiers]) => tiers.includes(tier))
        .map(([feature]) => feature);
}
function getTierLimits(tier) {
    return exports.TIER_LIMITS[tier];
}
function calculateEffectiveLimits(baseTier, activeAddons) {
    const baseLimits = { ...exports.TIER_LIMITS[baseTier] };
    for (const addonType of activeAddons) {
        const addon = exports.ADDON_EFFECTS[addonType];
        if (!addon)
            continue;
        Object.entries(addon.bonuses).forEach(([key, value]) => {
            const limitKey = key;
            const currentValue = baseLimits[limitKey];
            if (currentValue === null)
                return;
            if (typeof currentValue === 'number' && typeof value === 'number') {
                baseLimits[limitKey] = currentValue + value;
            }
        });
    }
    return baseLimits;
}
function isLimitExceeded(currentUsage, limit) {
    if (limit === null)
        return false;
    return currentUsage >= limit;
}
function isTierHigherOrEqual(tierA, tierB) {
    return exports.TIER_HIERARCHY[tierA] >= exports.TIER_HIERARCHY[tierB];
}
function getNextTier(currentTier) {
    const currentLevel = exports.TIER_HIERARCHY[currentTier];
    const nextTier = Object.entries(exports.TIER_HIERARCHY).find(([_, level]) => level === currentLevel + 1);
    return nextTier ? nextTier[0] : null;
}
function getUpgradeFeatures(currentTier, targetTier) {
    const currentFeatures = new Set(getTierFeatures(currentTier));
    const targetFeatures = getTierFeatures(targetTier);
    return targetFeatures.filter((feature) => !currentFeatures.has(feature));
}
//# sourceMappingURL=subscription-config.js.map