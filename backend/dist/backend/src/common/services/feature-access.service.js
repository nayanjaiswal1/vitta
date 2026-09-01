"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeatureAccessService = void 0;
const common_1 = require("@nestjs/common");
const subscription_config_1 = require("../config/subscription-config");
let FeatureAccessService = class FeatureAccessService {
    canAccessFeature(tier, feature) {
        return (0, subscription_config_1.hasFeatureAccess)(tier, feature);
    }
    canAccessFeatureWithAddons(tier, feature, activeAddons = []) {
        if (this.canAccessFeature(tier, feature)) {
            return true;
        }
        if (feature === subscription_config_1.FeatureFlag.PRIORITY_SUPPORT &&
            activeAddons.includes(subscription_config_1.AddonType.PRIORITY_SUPPORT)) {
            return true;
        }
        return false;
    }
    getMinimumTierForFeature(feature) {
        return (0, subscription_config_1.getRequiredTier)(feature);
    }
    getAccessibleFeatures(tier) {
        return (0, subscription_config_1.getTierFeatures)(tier);
    }
    getBaseLimits(tier) {
        return (0, subscription_config_1.getTierLimits)(tier);
    }
    getEffectiveLimits(tier, activeAddons = []) {
        return (0, subscription_config_1.calculateEffectiveLimits)(tier, activeAddons);
    }
    hasExceededLimit(tier, limitKey, currentUsage, activeAddons = []) {
        const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
        const limit = effectiveLimits[limitKey];
        if (typeof limit !== 'number' && limit !== null) {
            return false;
        }
        return (0, subscription_config_1.isLimitExceeded)(currentUsage, limit);
    }
    getRemainingUsage(tier, limitKey, currentUsage, activeAddons = []) {
        const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
        const limit = effectiveLimits[limitKey];
        if (limit === null)
            return null;
        if (typeof limit !== 'number')
            return null;
        const remaining = limit - currentUsage;
        return Math.max(0, remaining);
    }
    isTierSufficient(userTier, requiredTier) {
        return (0, subscription_config_1.isTierHigherOrEqual)(userTier, requiredTier);
    }
    getNextUpgradeTier(currentTier) {
        return (0, subscription_config_1.getNextTier)(currentTier);
    }
    getFeaturesUnlockedByUpgrade(currentTier, targetTier) {
        return (0, subscription_config_1.getUpgradeFeatures)(currentTier, targetTier);
    }
    checkAccess(tier, feature, activeAddons = []) {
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
    checkMultipleFeatures(tier, features, activeAddons = []) {
        const result = {};
        for (const feature of features) {
            result[feature] = this.canAccessFeatureWithAddons(tier, feature, activeAddons);
        }
        return result;
    }
    getLimitStatus(tier, usage, activeAddons = []) {
        const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
        const status = {};
        for (const key of Object.keys(effectiveLimits)) {
            const limit = effectiveLimits[key];
            const current = usage[key] ?? 0;
            let remaining = null;
            let percentage = null;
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
    canPerformAction(tier, limitKey, currentUsage, activeAddons = []) {
        const effectiveLimits = this.getEffectiveLimits(tier, activeAddons);
        const limit = effectiveLimits[limitKey];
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
};
exports.FeatureAccessService = FeatureAccessService;
exports.FeatureAccessService = FeatureAccessService = __decorate([
    (0, common_1.Injectable)()
], FeatureAccessService);
//# sourceMappingURL=feature-access.service.js.map