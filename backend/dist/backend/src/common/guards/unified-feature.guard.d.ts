import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FeatureAccessService } from '../services/feature-access.service';
import { FeatureFlag, SubscriptionTier } from '../config/subscription-config';
export declare const REQUIRED_FEATURE_KEY = "requiredFeature";
export declare const REQUIRED_TIER_KEY = "requiredTier";
export declare const CHECK_LIMIT_KEY = "checkLimit";
export declare const RequireFeature: (feature: FeatureFlag) => import("@nestjs/common").CustomDecorator<string>;
export declare const RequireTier: (tier: SubscriptionTier) => import("@nestjs/common").CustomDecorator<string>;
export declare const CheckLimit: (limitKey: string) => import("@nestjs/common").CustomDecorator<string>;
export declare class UnifiedFeatureGuard implements CanActivate {
    private reflector;
    private featureAccessService;
    constructor(reflector: Reflector, featureAccessService: FeatureAccessService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare const ProtectWithFeature: (feature: FeatureFlag, limitKey?: string) => (target: object, propertyKey?: string, descriptor?: PropertyDescriptor) => void;
