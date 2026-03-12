import { Injectable } from '@nestjs/common';
import {
  SubscriptionTier,
  FeatureFlag,
  AddonType,
  TierLimits,
  hasFeatureAccess,
  getRequiredTier,
  getTierLimits,
  calculateEffectiveLimits,
  isLimitExceeded,
  isTierHigherOrEqual,
  getNextTier,
  getUpgradeFeatures,
  getTierFeatures,
} from '../config/subscription-config';

/**
 * Centralized service for all feature access and limit checking
 * This is the ONLY place where permission logic should be implemented
 */
@Injectable()
export class FeatureAccessService {
  /**
   * Check if a user has access to a specific feature
   */
  canAccessFeature(tier: SubscriptionTier, feature: FeatureFlag): boolean {
    return hasFeatureAccess(tier, feature);
  }

  /**
   * Check if a user has access to a feature with addons considered
   * Some addons unlock features (e.g., PRIORITY_SUPPORT addon)
   */
  canAccessFeatureWithAddons(
    tier: SubscriptionTier,
    feature: FeatureFlag,
    activeAddons: AddonType[] = [],
  ): boolean {
    // Check base tier access first
    if (this.canAccessFeature(tier, feature)) {
      return true;
    }

    // Check if any addon unlocks this feature
    // For now, only PRIORITY_SUPPORT addon unlocks a feature
    if (
      feature === FeatureFlag.PRIORITY_SUPPORT &&
      activeAddons.includes(AddonType.PRIORITY_SUPPORT)
    ) {
      return true;
    }

    return false;
  }

  /**
   * Get minimum tier required for a feature
   */
  getMinimumTierForFeature(feature: FeatureFlag): SubscriptionTier | null {
    return getRequiredTier(feature);
  }

  /**
   * Get all features accessible at a tier level
   */
  getAccessibleFeatures(tier: SubscriptionTier): FeatureFlag[] {
    return getTierFeatures(tier);
  }

  /**
   * Get base limits for a tier
   */
  getBaseLimits(tier: SubscriptionTier): TierLimits {
    return getTierLimits(tier);
  }

  /**
   * Get effective limits with active addons applied
   */
  getEffectiveLimits(tier: SubscriptionTier, activeAddons: AddonType[] = []): TierLimits {
    return calculateEffectiveLimits(tier, activeAddons);
  }

  /**
   * Check if a specific usage metric has exceeded its limit
   */
  hasExceededLimit(
    tier: SubscriptionTier,
    limitKey: keyof TierLimits,
    currentUsage: number,
    activeAddons: AddonType[] = [],
  ): boolean {
    const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
    const limit = effectiveLimits[limitKey];

    // Type-safe check
    if (typeof limit !== 'number' && limit !== null) {
      return false;
    }

    return isLimitExceeded(currentUsage, limit as number | null);
  }

  /**
   * Get remaining usage for a specific limit
   */
  getRemainingUsage(
    tier: SubscriptionTier,
    limitKey: keyof TierLimits,
    currentUsage: number,
    activeAddons: AddonType[] = [],
  ): number | null {
    const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
    const limit = effectiveLimits[limitKey];

    // null means unlimited
    if (limit === null) return null;

    if (typeof limit !== 'number') return null;

    const remaining = limit - currentUsage;
    return Math.max(0, remaining);
  }

  /**
   * Check if tier A is higher or equal to tier B
   */
  isTierSufficient(userTier: SubscriptionTier, requiredTier: SubscriptionTier): boolean {
    return isTierHigherOrEqual(userTier, requiredTier);
  }

  /**
   * Get the next tier for upgrade
   */
  getNextUpgradeTier(currentTier: SubscriptionTier): SubscriptionTier | null {
    return getNextTier(currentTier);
  }

  /**
   * Get features that would be unlocked by upgrading
   */
  getFeaturesUnlockedByUpgrade(
    currentTier: SubscriptionTier,
    targetTier: SubscriptionTier,
  ): FeatureFlag[] {
    return getUpgradeFeatures(currentTier, targetTier);
  }

  /**
   * Comprehensive access check result
   */
  checkAccess(
    tier: SubscriptionTier,
    feature: FeatureFlag,
    activeAddons: AddonType[] = [],
  ): {
    hasAccess: boolean;
    requiredTier: SubscriptionTier | null;
    canUpgrade: boolean;
    nextTier: SubscriptionTier | null;
  } {
    const hasAccess = this.canAccessFeatureWithAddons(tier, feature, activeAddons);
    const requiredTier = this.getMinimumTierForFeature(feature);
    const nextTier = this.getNextUpgradeTier(tier);

    return {
      hasAccess,
      requiredTier,
      canUpgrade: !hasAccess && requiredTier !== null,
      nextTier,
    };
  }

  /**
   * Check multiple features at once
   */
  checkMultipleFeatures(
    tier: SubscriptionTier,
    features: FeatureFlag[],
    activeAddons: AddonType[] = [],
  ): Record<FeatureFlag, boolean> {
    const result: Partial<Record<FeatureFlag, boolean>> = {};

    for (const feature of features) {
      result[feature] = this.canAccessFeatureWithAddons(tier, feature, activeAddons);
    }

    return result as Record<FeatureFlag, boolean>;
  }

  /**
   * Get comprehensive limit status for all tracked metrics
   */
  getLimitStatus(
    tier: SubscriptionTier,
    usage: Partial<Record<keyof TierLimits, number>>,
    activeAddons: AddonType[] = [],
  ): Record<
    keyof TierLimits,
    {
      limit: number | null;
      current: number;
      remaining: number | null;
      exceeded: boolean;
      percentage: number | null;
    }
  > {
    const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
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
      const current = usage[key] ?? 0;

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
  }

  /**
   * Validate if an action can be performed based on limits
   */
  canPerformAction(
    tier: SubscriptionTier,
    limitKey: keyof TierLimits,
    currentUsage: number,
    activeAddons: AddonType[] = [],
  ): {
    allowed: boolean;
    reason?: string;
    limit?: number | null;
    current?: number;
    remaining?: number | null;
  } {
    const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
    const limit = effectiveLimits[limitKey];

    // Unlimited
    if (limit === null) {
      return { allowed: true };
    }

    if (typeof limit !== 'number') {
      return { allowed: true };
    }

    const exceeded = currentUsage >= limit;

    if (exceeded) {
      return {
        allowed: false,
        reason: `Limit reached for ${limitKey}. Current: ${currentUsage}, Limit: ${limit}`,
        limit,
        current: currentUsage,
        remaining: 0,
      };
    }

    return {
      allowed: true,
      limit,
      current: currentUsage,
      remaining: limit - currentUsage,
    };
  }
}
