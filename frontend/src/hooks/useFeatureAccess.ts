/**
 * Updated useFeatureAccess hook that uses centralized configuration
 * This replaces the old implementation with one that uses subscription-config.ts
 */

import { useMemo } from 'react';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { useAuthStore } from '../stores/authStore';
import { SubscriptionTier, FeatureFlag, AddonType } from '@/types/settings.types';
import type { TierLimits } from '@/types/settings.types';
import {
  hasFeatureAccess,
  getRequiredTier,
  getTierFeatures,
  getTierLimits,
  calculateEffectiveLimits,
  isLimitExceeded,
  isTierHigherOrEqual,
  getNextTier,
  getUpgradeFeatures,
} from '../config/subscription-config';

/**
 * Main hook for checking feature access
 * 100% backend-driven - uses allowedFeatures from backend
 * No frontend role checks - backend decides everything
 */
export function useFeatureAccess(feature: FeatureFlag): {
  hasAccess: boolean;
  requiredTier: SubscriptionTier | null;
  canUpgrade: boolean;
  nextTier: SubscriptionTier | null;
  currentTier: SubscriptionTier;
} {
  const { user } = useAuthStore();
  const { subscription } = useSubscriptionStore();

  const currentTier = subscription?.tier || user?.subscriptionTier || SubscriptionTier.FREE;

  return useMemo(() => {
    // Primary: Use backend-provided allowedFeatures (single source of truth)
    let access = false;
    if (user?.allowedFeatures) {
      // Backend has already determined access based on role, tier, and addons
      access = user.allowedFeatures.includes(feature);
    } else {
      // Fallback to client-side check only if backend data not loaded yet
      // This happens during initial page load before auth completes
      const activeAddons = subscription?.activeAddons || [];
      access = hasFeatureAccess(currentTier as SubscriptionTier, feature);

      // Check if addon unlocks the feature
      if (!access && feature === FeatureFlag.PRIORITY_SUPPORT) {
        access = activeAddons.includes(AddonType.PRIORITY_SUPPORT);
      }
    }

    const requiredTier = getRequiredTier(feature);
    const nextTier = getNextTier(currentTier as SubscriptionTier);

    return {
      hasAccess: access,
      requiredTier,
      canUpgrade: !access && requiredTier !== null,
      nextTier,
      currentTier: currentTier as SubscriptionTier,
    };
  }, [user?.allowedFeatures, currentTier, feature, subscription?.activeAddons]);
}

/**
 * Check multiple features at once
 */
export function useMultipleFeatureAccess(features: FeatureFlag[]): Record<FeatureFlag, boolean> {
  const { subscription } = useSubscriptionStore();

  const currentTier = subscription?.tier || SubscriptionTier.FREE;
  const activeAddons = subscription?.activeAddons || [];

  return useMemo(() => {
    const result: Partial<Record<FeatureFlag, boolean>> = {};

    for (const feature of features) {
      let access = hasFeatureAccess(currentTier, feature);

      // Check addon access
      if (!access && feature === FeatureFlag.PRIORITY_SUPPORT) {
        access = activeAddons.includes(AddonType.PRIORITY_SUPPORT);
      }

      result[feature] = access;
    }

    return result as Record<FeatureFlag, boolean>;
  }, [currentTier, features, activeAddons]);
}

/**
 * Get subscription status including limits and usage
 */
export function useSubscriptionStatus() {
  const { subscription, usage } = useSubscriptionStore();

  const currentTier = subscription?.tier || SubscriptionTier.FREE;
  const activeAddons = subscription?.activeAddons || [];

  const effectiveLimits = useMemo(
    () => calculateEffectiveLimits(currentTier, activeAddons),
    [currentTier, activeAddons],
  );

  const limitStatus = useMemo(() => {
    const status: Record<
      string,
      {
        limit: number | null;
        current: number;
        remaining: number | null;
        exceeded: boolean;
        percentage: number | null;
      }
    > = {};

    for (const key of Object.keys(effectiveLimits) as Array<keyof TierLimits>) {
      const limit = effectiveLimits[key];
      const current = (usage as any)?.[key] ?? 0;

      let remaining: number | null = null;
      let percentage: number | null = null;
      let exceeded = false;

      if (typeof limit === 'number' && typeof current === 'number') {
        remaining = Math.max(0, limit - current);
        percentage = (current / limit) * 100;
        exceeded = current >= limit;
      }

      status[key] = {
        limit,
        current,
        remaining,
        exceeded,
        percentage,
      };
    }

    return status;
  }, [effectiveLimits, usage]);

  return {
    tier: currentTier,
    effectiveLimits,
    limits: effectiveLimits, // Add alias for backward compatibility
    usage,
    limitStatus,
    isActive: subscription?.status === 'active',
    hasActiveSubscription: subscription?.status === 'active',
    isTrialing: subscription?.status === 'trialing',
    isCanceled: subscription?.status === 'canceled',
    hasReachedLimit: (resource: keyof TierLimits) => {
      const limit = effectiveLimits[resource];
      const current = (usage as any)?.[resource] ?? 0;

      // null = unlimited
      if (limit === null) return false;

      // Check if limit exceeded
      if (typeof limit === 'number' && typeof current === 'number') {
        return current >= limit;
      }

      return false;
    },
  };
}

/**
 * Get all features accessible at current tier
 */
export function useAccessibleFeatures(): FeatureFlag[] {
  const { subscription } = useSubscriptionStore();
  const currentTier = subscription?.tier || SubscriptionTier.FREE;

  return useMemo(() => getTierFeatures(currentTier), [currentTier]);
}

/**
 * Get upgrade information
 */
export function useUpgradeInfo(targetTier?: SubscriptionTier) {
  const { subscription } = useSubscriptionStore();
  const currentTier = subscription?.tier || SubscriptionTier.FREE;

  const nextTier = useMemo(() => {
    if (targetTier) return targetTier;
    return getNextTier(currentTier);
  }, [currentTier, targetTier]);

  const upgradeFeatures = useMemo(() => {
    if (!nextTier) return [];
    return getUpgradeFeatures(currentTier, nextTier);
  }, [currentTier, nextTier]);

  const canUpgrade = useMemo(() => {
    if (!nextTier) return false;
    return !isTierHigherOrEqual(currentTier, nextTier);
  }, [currentTier, nextTier]);

  return {
    currentTier,
    nextTier,
    canUpgrade,
    upgradeFeatures,
  };
}

/**
 * Check if a specific limit has been exceeded
 */
export function useUsageLimitCheck(limitKey: keyof TierLimits): {
  exceeded: boolean;
  limit: number | null;
  current: number;
  remaining: number | null;
  percentage: number | null;
} {
  const { subscription, usage } = useSubscriptionStore();

  const currentTier = subscription?.tier || SubscriptionTier.FREE;
  const activeAddons = subscription?.activeAddons || [];

  return useMemo(() => {
    const effectiveLimits = calculateEffectiveLimits(currentTier, activeAddons);
    const limit = effectiveLimits[limitKey];
    const current = (usage as any)?.[limitKey] ?? 0;

    let remaining: number | null = null;
    let percentage: number | null = null;
    let exceeded = false;

    if (typeof limit === 'number' && typeof current === 'number') {
      remaining = Math.max(0, limit - current);
      percentage = (current / limit) * 100;
      exceeded = isLimitExceeded(current, limit);
    }

    return {
      exceeded,
      limit,
      current,
      remaining,
      percentage,
    };
  }, [currentTier, activeAddons, limitKey, usage]);
}

/**
 * Comprehensive permission check (combines feature and limit checks)
 */
export function usePermissionCheck(
  feature: FeatureFlag,
  limitKey?: keyof TierLimits,
): {
  allowed: boolean;
  reason?: string;
  featureAccess: ReturnType<typeof useFeatureAccess>;
  limitCheck?: ReturnType<typeof useUsageLimitCheck>;
} {
  const featureAccess = useFeatureAccess(feature);
  const limitCheck = useUsageLimitCheck(limitKey!);

  return useMemo(() => {
    const effectiveLimitCheck = limitKey ? limitCheck : undefined;

    // Check feature access first
    if (!featureAccess.hasAccess) {
      return {
        allowed: false,
        reason: `Feature requires ${featureAccess.requiredTier} tier`,
        featureAccess,
        limitCheck: effectiveLimitCheck,
      };
    }

    // Check usage limit if specified
    if (effectiveLimitCheck?.exceeded) {
      return {
        allowed: false,
        reason: `Usage limit exceeded: ${effectiveLimitCheck.current}/${effectiveLimitCheck.limit}`,
        featureAccess,
        limitCheck: effectiveLimitCheck,
      };
    }

    return {
      allowed: true,
      featureAccess,
      limitCheck: effectiveLimitCheck,
    };
  }, [featureAccess, limitCheck, limitKey]);
}
