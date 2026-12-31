import api from './api';
import { SubscriptionTier } from '@/types/settings.types';

export interface SubscriptionResponse {
  /** Present when fetched with `?include=usage`. */
  usage?: UsageResponse;
  id: string;
  userId?: string;
  tier: SubscriptionTier;
  status: 'active' | 'expired' | 'trial' | 'cancelled' | 'trialing';
  startDate?: string;
  endDate?: string;
  trialEndsAt?: string;
  features?: string[];
  addons?: string[];
  billingCycle?: 'monthly' | 'yearly';
  amount?: number;
  currency?: string;
  price?: number;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  isActive?: boolean;
  limits: {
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
    // Optional extended limits (may be returned by some backend versions)
    maxGoals?: number | null;
    maxRecurringTransactions?: number | null;
    maxFileUploads?: number | null;
    aiInsightsLimit?: number | null;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface UsageResponse {
  transactionsCount: number;
  accountsCount: number;
  categoriesCount: number;
  budgetsCount: number;
  lastUpdated: string;
}

export const subscriptionApi = {
  /** The user's plan and usage. The API client has already unwrapped the response. */
  getCurrent: (): Promise<SubscriptionResponse> =>
    api.get('/subscriptions/current', { params: { include: 'usage' } }),
};
