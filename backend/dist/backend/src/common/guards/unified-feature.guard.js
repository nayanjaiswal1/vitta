"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProtectWithFeature = exports.UnifiedFeatureGuard = exports.CheckLimit = exports.RequireTier = exports.RequireFeature = exports.CHECK_LIMIT_KEY = exports.REQUIRED_TIER_KEY = exports.REQUIRED_FEATURE_KEY = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const feature_access_service_1 = require("../services/feature-access.service");
const subscription_config_1 = require("../config/subscription-config");
exports.REQUIRED_FEATURE_KEY = 'requiredFeature';
exports.REQUIRED_TIER_KEY = 'requiredTier';
exports.CHECK_LIMIT_KEY = 'checkLimit';
const RequireFeature = (feature) => (0, common_1.SetMetadata)(exports.REQUIRED_FEATURE_KEY, feature);
exports.RequireFeature = RequireFeature;
const RequireTier = (tier) => (0, common_1.SetMetadata)(exports.REQUIRED_TIER_KEY, tier);
exports.RequireTier = RequireTier;
const CheckLimit = (limitKey) => (0, common_1.SetMetadata)(exports.CHECK_LIMIT_KEY, limitKey);
exports.CheckLimit = CheckLimit;
let UnifiedFeatureGuard = class UnifiedFeatureGuard {
    constructor(reflector, featureAccessService) {
        this.reflector = reflector;
        this.featureAccessService = featureAccessService;
    }
    async canActivate(context) {
        const requiredFeature = this.reflector.getAllAndOverride(exports.REQUIRED_FEATURE_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        const requiredTier = this.reflector.getAllAndOverride(exports.REQUIRED_TIER_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        const checkLimitKey = this.reflector.getAllAndOverride(exports.CHECK_LIMIT_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!requiredFeature && !requiredTier && !checkLimitKey) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.ForbiddenException('User not authenticated');
        }
        const userTier = user.subscriptionTier || subscription_config_1.SubscriptionTier.FREE;
        const activeAddons = user.activeAddons || [];
        const usage = user.usage || {};
        if (requiredTier) {
            const hasTier = this.featureAccessService.isTierSufficient(userTier, requiredTier);
            if (!hasTier) {
                throw new common_1.ForbiddenException({
                    message: `This feature requires ${requiredTier} tier or higher`,
                    requiredTier,
                    currentTier: userTier,
                    upgradeRequired: true,
                });
            }
        }
        if (requiredFeature) {
            const accessCheck = this.featureAccessService.checkAccess(userTier, requiredFeature, activeAddons);
            if (!accessCheck.hasAccess) {
                throw new common_1.ForbiddenException({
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
        if (checkLimitKey) {
            const currentUsage = usage[checkLimitKey] || 0;
            const actionCheck = this.featureAccessService.canPerformAction(userTier, checkLimitKey, currentUsage, activeAddons);
            if (!actionCheck.allowed) {
                throw new common_1.ForbiddenException({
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
};
exports.UnifiedFeatureGuard = UnifiedFeatureGuard;
exports.UnifiedFeatureGuard = UnifiedFeatureGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        feature_access_service_1.FeatureAccessService])
], UnifiedFeatureGuard);
const ProtectWithFeature = (feature, limitKey) => {
    return (target, propertyKey, descriptor) => {
        (0, common_1.SetMetadata)(exports.REQUIRED_FEATURE_KEY, feature)(target, propertyKey, descriptor);
        if (limitKey) {
            (0, common_1.SetMetadata)(exports.CHECK_LIMIT_KEY, limitKey)(target, propertyKey, descriptor);
        }
    };
};
exports.ProtectWithFeature = ProtectWithFeature;
//# sourceMappingURL=unified-feature.guard.js.map