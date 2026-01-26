import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  SubscriptionTier,
  AddonType,
  TierLimits,
  getTierLimits,
  calculateEffectiveLimits,
} from '@/config/subscription-config';

interface SubscriptionData {
  tier: SubscriptionTier;
  status: 'active' | 'expired' | 'trialing' | 'canceled' | 'past_due';
  startDate: string;
  endDate?: string;
  trialEndsAt?: string;
  features: string[];
  limits: TierLimits;
  activeAddons: AddonType[]; // Track active addons
  billingCycle?: 'monthly' | 'yearly';
  price?: number;
}

interface UsageStats {
  transactionsCount: number;
  accountsCount: number;
  categoriesCount: number;
  budgetsCount: number;
  reportsCount: number;
  apiCallsCount: number;
  storageUsedGB: number;
}

interface SubscriptionState {
  subscription: SubscriptionData | null;
  usage: UsageStats;
  setSubscription: (subscription: Partial<SubscriptionData>) => void;
  setUsage: (usage: Partial<UsageStats>) => void;
  upgradeTier: (tier: SubscriptionTier) => void;
  addAddon: (addon: AddonType) => void;
  removeAddon: (addon: AddonType) => void;
  isTrialActive: () => boolean;
  hasReachedLimit: (resource: keyof TierLimits) => boolean;
  getRemainingUsage: (resource: keyof TierLimits) => number;
  getEffectiveLimits: () => TierLimits;
}

/**
 * Subscription Store
 * Manages user subscription tier, status, usage limits, and addons
 * Uses centralized subscription configuration
 */
export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    (set, get) => ({
      subscription: {
        tier: SubscriptionTier.FREE,
        status: 'active',
        startDate: new Date().toISOString(),
        features: [],
        limits: getTierLimits(SubscriptionTier.FREE),
        activeAddons: [],
      },
      usage: {
        transactionsCount: 0,
        accountsCount: 0,
        categoriesCount: 0,
        budgetsCount: 0,
        reportsCount: 0,
        apiCallsCount: 0,
        storageUsedGB: 0,
      },

      setSubscription: (subscription) =>
        set((state) => {
          const newTier = subscription.tier || state.subscription?.tier || SubscriptionTier.FREE;
          const newAddons = subscription.activeAddons || state.subscription?.activeAddons || [];

          return {
            subscription: {
              ...(state.subscription || {}),
              ...subscription,
              tier: newTier,
              activeAddons: newAddons,
              limits: calculateEffectiveLimits(newTier, newAddons),
            } as SubscriptionData,
          };
        }),

      setUsage: (usage) =>
        set((state) => ({
          usage: { ...state.usage, ...usage },
        })),

      upgradeTier: (tier) =>
        set((state) => {
          const activeAddons = state.subscription?.activeAddons || [];
          return {
            subscription: {
              ...(state.subscription || {}),
              tier,
              limits: calculateEffectiveLimits(tier, activeAddons),
              status: 'active',
            } as SubscriptionData,
          };
        }),

      addAddon: (addon) =>
        set((state) => {
          if (!state.subscription) return state;

          const activeAddons = [...state.subscription.activeAddons];
          if (!activeAddons.includes(addon)) {
            activeAddons.push(addon);
          }

          return {
            subscription: {
              ...state.subscription,
              activeAddons,
              limits: calculateEffectiveLimits(state.subscription.tier, activeAddons),
            },
          };
        }),

      removeAddon: (addon) =>
        set((state) => {
          if (!state.subscription) return state;

          const activeAddons = state.subscription.activeAddons.filter((a) => a !== addon);

          return {
            subscription: {
              ...state.subscription,
              activeAddons,
              limits: calculateEffectiveLimits(state.subscription.tier, activeAddons),
            },
          };
        }),

      isTrialActive: () => {
        const { subscription } = get();
        if (!subscription?.trialEndsAt) return false;
        return new Date(subscription.trialEndsAt) > new Date();
      },

      hasReachedLimit: (resource) => {
        const { subscription, usage } = get();
        if (!subscription) return false;

        const effectiveLimits = calculateEffectiveLimits(
          subscription.tier,
          subscription.activeAddons,
        );
        const limit = effectiveLimits[resource];

        // null = unlimited
        if (limit === null) return false;

        // Get current usage
        const usageValue = (usage as any)[resource] || 0;

        return usageValue >= limit;
      },

      getRemainingUsage: (resource) => {
        const { subscription, usage } = get();
        if (!subscription) return 0;

        const effectiveLimits = calculateEffectiveLimits(
          subscription.tier,
          subscription.activeAddons,
        );
        const limit = effectiveLimits[resource];

        // null = unlimited
        if (limit === null) return Infinity;

        // Get current usage
        const usageValue = (usage as any)[resource] || 0;

        return Math.max(0, (limit as number) - usageValue);
      },

      getEffectiveLimits: () => {
        const { subscription } = get();
        if (!subscription) return getTierLimits(SubscriptionTier.FREE);

        return calculateEffectiveLimits(subscription.tier, subscription.activeAddons);
      },
    }),
    {
      name: 'fms-subscription',
    },
  ),
);
