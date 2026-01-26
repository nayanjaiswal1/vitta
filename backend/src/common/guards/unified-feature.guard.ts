import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FeatureAccessService } from '../services/feature-access.service';
import { FeatureFlag, SubscriptionTier, AddonType } from '../config/subscription-config';

// Metadata keys
export const REQUIRED_FEATURE_KEY = 'requiredFeature';
export const REQUIRED_TIER_KEY = 'requiredTier';
export const CHECK_LIMIT_KEY = 'checkLimit';

// Decorators
export const RequireFeature = (feature: FeatureFlag) =>
  SetMetadata(REQUIRED_FEATURE_KEY, feature);

export const RequireTier = (tier: SubscriptionTier) =>
  SetMetadata(REQUIRED_TIER_KEY, tier);

export const CheckLimit = (limitKey: string) =>
  SetMetadata(CHECK_LIMIT_KEY, limitKey);

/**
 * Unified guard for all feature access and limit checking
 * Replaces: FeatureGateGuard, FeatureAccessGuard, UsageLimitGuard
 */
@Injectable()
export class UnifiedFeatureGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private featureAccessService: FeatureAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get metadata from handler or class
    const requiredFeature = this.reflector.getAllAndOverride<FeatureFlag>(
      REQUIRED_FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );

    const requiredTier = this.reflector.getAllAndOverride<SubscriptionTier>(
      REQUIRED_TIER_KEY,
      [context.getHandler(), context.getClass()],
    );

    const checkLimitKey = this.reflector.getAllAndOverride<string>(
      CHECK_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no requirements specified, allow access
    if (!requiredFeature && !requiredTier && !checkLimitKey) {
      return true;
    }

    // Get user from request
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Get subscription info (should be attached to user by auth middleware)
    const userTier: SubscriptionTier = user.subscriptionTier || SubscriptionTier.FREE;
    const activeAddons: AddonType[] = user.activeAddons || [];
    const usage = user.usage || {};

    // Check required tier
    if (requiredTier) {
      const hasTier = this.featureAccessService.isTierSufficient(
        userTier,
        requiredTier,
      );

      if (!hasTier) {
        throw new ForbiddenException({
          message: `This feature requires ${requiredTier} tier or higher`,
          requiredTier,
          currentTier: userTier,
          upgradeRequired: true,
        });
      }
    }

    // Check required feature
    if (requiredFeature) {
      const accessCheck = this.featureAccessService.checkAccess(
        userTier,
        requiredFeature,
        activeAddons,
      );

      if (!accessCheck.hasAccess) {
        throw new ForbiddenException({
          message: `Feature '${requiredFeature}' is not available in your plan`,
          feature: requiredFeature,
          requiredTier: accessCheck.requiredTier,
          currentTier: userTier,
          canUpgrade: accessCheck.canUpgrade,
          nextTier: accessCheck.nextTier,
          upgradeRequired: true,
        });
      }
    }

    // Check usage limit
    if (checkLimitKey) {
      const currentUsage = usage[checkLimitKey] || 0;

      const actionCheck = this.featureAccessService.canPerformAction(
        userTier,
        checkLimitKey as any,
        currentUsage,
        activeAddons,
      );

      if (!actionCheck.allowed) {
        throw new ForbiddenException({
          message: actionCheck.reason || 'Usage limit exceeded',
          limitKey: checkLimitKey,
          limit: actionCheck.limit,
          current: actionCheck.current,
          remaining: actionCheck.remaining,
          limitExceeded: true,
        });
      }
    }

    return true;
  }
}

/**
 * Combined decorator for common use cases
 */
export const ProtectWithFeature = (
  feature: FeatureFlag,
  limitKey?: string,
) => {
  return (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) => {
    // Apply feature requirement
    SetMetadata(REQUIRED_FEATURE_KEY, feature)(target, propertyKey, descriptor);

    // Apply limit check if provided
    if (limitKey) {
      SetMetadata(CHECK_LIMIT_KEY, limitKey)(target, propertyKey, descriptor);
    }
  };
};
