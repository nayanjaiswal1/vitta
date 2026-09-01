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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DynamicFeatureAccessService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicFeatureAccessService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const schedule_1 = require("@nestjs/schedule");
let DynamicFeatureAccessService = DynamicFeatureAccessService_1 = class DynamicFeatureAccessService {
    constructor(featureFlagRepository, tierAccessRepository, userOverrideRepository, userRepository) {
        this.featureFlagRepository = featureFlagRepository;
        this.tierAccessRepository = tierAccessRepository;
        this.userOverrideRepository = userOverrideRepository;
        this.userRepository = userRepository;
        this.logger = new common_1.Logger(DynamicFeatureAccessService_1.name);
        this.featureCache = new Map();
        this.userOverrideCache = new Map();
        this.cacheInitialized = false;
        this.initializeCache();
    }
    async initializeCache() {
        try {
            await this.refreshCache();
            this.cacheInitialized = true;
            this.logger.log('Feature flag cache initialized');
        }
        catch (error) {
            this.logger.error('Failed to initialize feature cache', error);
        }
    }
    async refreshCache() {
        try {
            const features = await this.featureFlagRepository.find({
                where: { isActive: true },
                relations: ['tierAccess'],
            });
            this.featureCache.clear();
            for (const feature of features) {
                const tiers = feature.tierAccess
                    .filter((access) => access.isEnabled)
                    .map((access) => access.tier);
                this.featureCache.set(feature.key, {
                    flag: feature,
                    tiers,
                    lastUpdated: new Date(),
                });
            }
            this.logger.log(`Feature cache refreshed: ${features.length} features loaded`);
        }
        catch (error) {
            this.logger.error('Failed to refresh feature cache', error);
        }
    }
    async hasFeature(userId, featureKey) {
        if (!this.cacheInitialized) {
            await this.initializeCache();
        }
        const override = await this.getUserOverride(userId, featureKey);
        if (override !== null) {
            return override;
        }
        const user = await this.userRepository.findOne({
            where: { id: userId },
            select: ['id'],
        });
        if (!user) {
            return false;
        }
        const featureEntry = this.featureCache.get(featureKey);
        if (!featureEntry) {
            this.logger.warn(`Feature ${featureKey} not found in cache`);
            return false;
        }
        return featureEntry.tiers.includes(entities_1.SubscriptionTier.FREE);
    }
    async hasFeatures(userId, featureKeys) {
        const results = {};
        await Promise.all(featureKeys.map(async (key) => {
            results[key] = await this.hasFeature(userId, key);
        }));
        return results;
    }
    async getUserFeatures(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            select: ['id'],
        });
        if (!user) {
            return [];
        }
        const features = [];
        for (const [key, entry] of this.featureCache.entries()) {
            const hasTierAccess = entry.tiers.includes(entities_1.SubscriptionTier.FREE);
            const override = await this.getUserOverride(userId, key);
            if (override !== null) {
                if (override)
                    features.push(key);
            }
            else if (hasTierAccess) {
                features.push(key);
            }
        }
        return features;
    }
    async getUserOverride(userId, featureKey) {
        const userCache = this.userOverrideCache.get(userId);
        if (userCache && userCache.has(featureKey)) {
            return userCache.get(featureKey);
        }
        const feature = this.featureCache.get(featureKey);
        if (!feature)
            return null;
        const override = await this.userOverrideRepository.findOne({
            where: {
                userId,
                featureFlagId: feature.flag.id,
            },
        });
        if (!override)
            return null;
        if (override.expiresAt && override.expiresAt < new Date()) {
            return null;
        }
        if (!this.userOverrideCache.has(userId)) {
            this.userOverrideCache.set(userId, new Map());
        }
        this.userOverrideCache.get(userId).set(featureKey, override.isEnabled);
        return override.isEnabled;
    }
    clearUserCache(userId) {
        this.userOverrideCache.delete(userId);
    }
    async getAllFeatures() {
        return this.featureFlagRepository.find({
            relations: ['tierAccess'],
            order: { category: 'ASC', name: 'ASC' },
        });
    }
    async getFeaturesByCategory(category) {
        return this.featureFlagRepository.find({
            where: { category, isActive: true },
            relations: ['tierAccess'],
            order: { name: 'ASC' },
        });
    }
    async getCategories() {
        const features = await this.featureFlagRepository.find({
            select: ['category'],
        });
        const categories = new Set(features.map((f) => f.category).filter((c) => c));
        return Array.from(categories).sort();
    }
    async createFeature(data) {
        const feature = this.featureFlagRepository.create({
            key: data.key.toUpperCase().replace(/\s+/g, '_'),
            name: data.name,
            description: data.description,
            category: data.category,
            isSystem: false,
            isActive: true,
        });
        const savedFeature = await this.featureFlagRepository.save(feature);
        const tierAccessEntries = data.tiers.map((tier) => this.tierAccessRepository.create({
            featureFlagId: savedFeature.id,
            tier,
            isEnabled: true,
        }));
        await this.tierAccessRepository.save(tierAccessEntries);
        await this.refreshCache();
        return savedFeature;
    }
    async updateFeature(id, data) {
        const feature = await this.featureFlagRepository.findOne({
            where: { id },
            relations: ['tierAccess'],
        });
        if (!feature) {
            throw new common_1.NotFoundException('Feature flag not found');
        }
        if (data.name)
            feature.name = data.name;
        if (data.description !== undefined)
            feature.description = data.description;
        if (data.category !== undefined)
            feature.category = data.category;
        if (data.isActive !== undefined)
            feature.isActive = data.isActive;
        await this.featureFlagRepository.save(feature);
        if (data.tiers) {
            await this.tierAccessRepository.delete({ featureFlagId: id });
            const tierAccessEntries = data.tiers.map((tier) => this.tierAccessRepository.create({
                featureFlagId: id,
                tier,
                isEnabled: true,
            }));
            await this.tierAccessRepository.save(tierAccessEntries);
        }
        await this.refreshCache();
        return this.featureFlagRepository.findOne({
            where: { id },
            relations: ['tierAccess'],
        });
    }
    async deleteFeature(id) {
        const feature = await this.featureFlagRepository.findOne({
            where: { id },
        });
        if (!feature) {
            throw new common_1.NotFoundException('Feature flag not found');
        }
        if (feature.isSystem) {
            throw new Error('Cannot delete system feature flags');
        }
        await this.featureFlagRepository.remove(feature);
        await this.refreshCache();
    }
    async setUserOverride(userId, featureKey, isEnabled, grantedBy, reason, expiresAt) {
        const feature = this.featureCache.get(featureKey);
        if (!feature) {
            throw new common_1.NotFoundException(`Feature ${featureKey} not found`);
        }
        let override = await this.userOverrideRepository.findOne({
            where: {
                userId,
                featureFlagId: feature.flag.id,
            },
        });
        if (override) {
            override.isEnabled = isEnabled;
            override.reason = reason ?? null;
            override.grantedByUserId = grantedBy;
            override.expiresAt = expiresAt ?? null;
        }
        else {
            override = this.userOverrideRepository.create({
                userId,
                featureFlagId: feature.flag.id,
                isEnabled,
                reason: reason ?? null,
                grantedByUserId: grantedBy,
                expiresAt: expiresAt ?? null,
            });
        }
        const saved = await this.userOverrideRepository.save(override);
        this.clearUserCache(userId);
        return saved;
    }
    async removeUserOverride(userId, featureKey) {
        const feature = this.featureCache.get(featureKey);
        if (!feature) {
            throw new common_1.NotFoundException(`Feature ${featureKey} not found`);
        }
        await this.userOverrideRepository.delete({
            userId,
            featureFlagId: feature.flag.id,
        });
        this.clearUserCache(userId);
    }
    async getUserOverrides(userId) {
        return this.userOverrideRepository.find({
            where: { userId },
            relations: ['featureFlag'],
        });
    }
    async batchSetUserOverrides(userId, overrides, grantedBy, reason) {
        for (const [featureKey, isEnabled] of Object.entries(overrides)) {
            await this.setUserOverride(userId, featureKey, isEnabled, grantedBy, reason);
        }
    }
    async getFeatureStats() {
        const features = await this.getAllFeatures();
        const stats = {
            totalFeatures: features.length,
            activeFeatures: features.filter((f) => f.isActive).length,
            featuresByCategory: {},
            featuresByTier: {
                [entities_1.SubscriptionTier.FREE]: 0,
                [entities_1.SubscriptionTier.BASIC]: 0,
                [entities_1.SubscriptionTier.PREMIUM]: 0,
                [entities_1.SubscriptionTier.ENTERPRISE]: 0,
            },
        };
        for (const feature of features) {
            if (feature.category) {
                stats.featuresByCategory[feature.category] =
                    (stats.featuresByCategory[feature.category] || 0) + 1;
            }
            for (const rawAccess of feature.tierAccess) {
                const access = rawAccess;
                if (access.isEnabled) {
                    stats.featuresByTier[access.tier]++;
                }
            }
        }
        return stats;
    }
};
exports.DynamicFeatureAccessService = DynamicFeatureAccessService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DynamicFeatureAccessService.prototype, "refreshCache", null);
exports.DynamicFeatureAccessService = DynamicFeatureAccessService = DynamicFeatureAccessService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.FeatureFlag)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.TierFeatureAccess)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.UserFeatureOverride)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], DynamicFeatureAccessService);
//# sourceMappingURL=dynamic-feature-access.service.js.map