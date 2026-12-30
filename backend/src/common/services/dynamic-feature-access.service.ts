import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FeatureFlag,
  TierFeatureAccess,
  UserFeatureOverride,
  User,
  SubscriptionTier,
} from '@database/entities';
import { Cron, CronExpression } from '@nestjs/schedule';

interface FeatureCacheEntry {
  flag: FeatureFlag;
  tiers: SubscriptionTier[];
  lastUpdated: Date;
}

/**
 * Dynamic Feature Access Service
 * Manages feature flags from database with caching for performance
 */
@Injectable()
export class DynamicFeatureAccessService {
  private readonly logger = new Logger(DynamicFeatureAccessService.name);
  private featureCache: Map<string, FeatureCacheEntry> = new Map();
  private userOverrideCache: Map<string, Map<string, boolean>> = new Map();
  private cacheInitialized = false;

  constructor(
    @InjectRepository(FeatureFlag)
    private featureFlagRepository: Repository<FeatureFlag>,
    @InjectRepository(TierFeatureAccess)
    private tierAccessRepository: Repository<TierFeatureAccess>,
    @InjectRepository(UserFeatureOverride)
    private userOverrideRepository: Repository<UserFeatureOverride>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    this.initializeCache();
  }

  /**
   * Initialize cache on service startup
   */
  private async initializeCache() {
    try {
      await this.refreshCache();
      this.cacheInitialized = true;
      this.logger.log('Feature flag cache initialized');
    } catch (error) {
      this.logger.error('Failed to initialize feature cache', error);
    }
  }

  /**
   * Refresh cache every 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async refreshCache() {
    try {
      const features = await this.featureFlagRepository.find({
        where: { isActive: true },
        relations: { tierAccess: true },
      });

      this.featureCache.clear();

      for (const feature of features) {
        const tiers = (feature.tierAccess as { isEnabled: boolean; tier: SubscriptionTier }[])
          .filter((access) => access.isEnabled)
          .map((access) => access.tier);

        this.featureCache.set(feature.key, {
          flag: feature,
          tiers,
          lastUpdated: new Date(),
        });
      }

      this.logger.log(`Feature cache refreshed: ${features.length} features loaded`);
    } catch (error) {
      this.logger.error('Failed to refresh feature cache', error);
    }
  }

  /**
   * Check if a user has access to a specific feature
   */
  async hasFeature(userId: string, featureKey: string): Promise<boolean> {
    if (!this.cacheInitialized) {
      await this.initializeCache();
    }

    // Check user override first
    const override = await this.getUserOverride(userId, featureKey);
    if (override !== null) {
      return override;
    }

    // Get user's subscription tier
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      return false;
    }

    // Check tier-based access
    // TODO: join Subscription table for subscriptionTier
    const featureEntry = this.featureCache.get(featureKey);
    if (!featureEntry) {
      this.logger.warn(`Feature ${featureKey} not found in cache`);
      return false;
    }

    return featureEntry.tiers.includes(SubscriptionTier.FREE);
  }

  /**
   * Check multiple features at once
   */
  async hasFeatures(userId: string, featureKeys: string[]): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    await Promise.all(
      featureKeys.map(async (key) => {
        results[key] = await this.hasFeature(userId, key);
      }),
    );

    return results;
  }

  /**
   * Get all features available to a user
   */
  async getUserFeatures(userId: string): Promise<string[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      return [];
    }

    // TODO: join Subscription table for subscriptionTier
    const features: string[] = [];

    for (const [key, entry] of this.featureCache.entries()) {
      // Check tier access
      const hasTierAccess = entry.tiers.includes(SubscriptionTier.FREE);

      // Check override
      const override = await this.getUserOverride(userId, key);

      if (override !== null) {
        if (override) features.push(key);
      } else if (hasTierAccess) {
        features.push(key);
      }
    }

    return features;
  }

  /**
   * Get user-specific feature override
   */
  private async getUserOverride(userId: string, featureKey: string): Promise<boolean | null> {
    // Check cache first
    const userCache = this.userOverrideCache.get(userId);
    if (userCache && userCache.has(featureKey)) {
      return userCache.get(featureKey)!;
    }

    // Load from database
    const feature = this.featureCache.get(featureKey);
    if (!feature) return null;

    const override = await this.userOverrideRepository.findOne({
      where: {
        userId,
        featureFlagId: feature.flag.id,
      },
    });

    if (!override) return null;

    // Check if expired
    if (override.expiresAt && override.expiresAt < new Date()) {
      return null;
    }

    // Cache the result
    if (!this.userOverrideCache.has(userId)) {
      this.userOverrideCache.set(userId, new Map());
    }
    this.userOverrideCache.get(userId)!.set(featureKey, override.isEnabled);

    return override.isEnabled;
  }

  /**
   * Clear user override cache
   */
  clearUserCache(userId: string) {
    this.userOverrideCache.delete(userId);
  }

  /**
   * Get all feature flags with their tier access
   */
  async getAllFeatures(): Promise<FeatureFlag[]> {
    return this.featureFlagRepository.find({
      relations: { tierAccess: true },
      order: { category: 'ASC', name: 'ASC' },
    });
  }

  /**
   * Get features by category
   */
  async getFeaturesByCategory(category: string): Promise<FeatureFlag[]> {
    return this.featureFlagRepository.find({
      where: { category, isActive: true },
      relations: { tierAccess: true },
      order: { name: 'ASC' },
    });
  }

  /**
   * Get all categories
   */
  async getCategories(): Promise<string[]> {
    const features = await this.featureFlagRepository.find({
      select: { category: true },
    });

    const categories = new Set(features.map((f) => f.category).filter((c) => c));

    return Array.from(categories).sort();
  }

  /**
   * Create a new feature flag
   */
  async createFeature(data: {
    key: string;
    name: string;
    description?: string;
    category?: string;
    tiers: SubscriptionTier[];
  }): Promise<FeatureFlag> {
    const feature = this.featureFlagRepository.create({
      key: data.key.toUpperCase().replace(/\s+/g, '_'),
      name: data.name,
      description: data.description,
      category: data.category,
      isSystem: false,
      isActive: true,
    });

    const savedFeature = await this.featureFlagRepository.save(feature);

    // Create tier access entries
    const tierAccessEntries = data.tiers.map((tier) =>
      this.tierAccessRepository.create({
        featureFlagId: savedFeature.id,
        tier,
        isEnabled: true,
      }),
    );

    await this.tierAccessRepository.save(tierAccessEntries);

    // Refresh cache
    await this.refreshCache();

    return savedFeature;
  }

  /**
   * Update a feature flag
   */
  async updateFeature(
    id: string,
    data: {
      name?: string;
      description?: string;
      category?: string;
      isActive?: boolean;
      tiers?: SubscriptionTier[];
    },
  ): Promise<FeatureFlag> {
    const feature = await this.featureFlagRepository.findOne({
      where: { id },
      relations: { tierAccess: true },
    });

    if (!feature) {
      throw new NotFoundException('Feature flag not found');
    }

    // Update basic fields
    if (data.name) feature.name = data.name;
    if (data.description !== undefined) feature.description = data.description;
    if (data.category !== undefined) feature.category = data.category;
    if (data.isActive !== undefined) feature.isActive = data.isActive;

    await this.featureFlagRepository.save(feature);

    // Update tier access if provided
    if (data.tiers) {
      // Remove old tier access
      await this.tierAccessRepository.delete({ featureFlagId: id });

      // Create new tier access
      const tierAccessEntries = data.tiers.map((tier) =>
        this.tierAccessRepository.create({
          featureFlagId: id,
          tier,
          isEnabled: true,
        }),
      );

      await this.tierAccessRepository.save(tierAccessEntries);
    }

    // Refresh cache
    await this.refreshCache();

    return this.featureFlagRepository.findOne({
      where: { id },
      relations: { tierAccess: true },
    })!;
  }

  /**
   * Delete a feature flag (only non-system flags)
   */
  async deleteFeature(id: string): Promise<void> {
    const feature = await this.featureFlagRepository.findOne({
      where: { id },
    });

    if (!feature) {
      throw new NotFoundException('Feature flag not found');
    }

    if (feature.isSystem) {
      throw new Error('Cannot delete system feature flags');
    }

    await this.featureFlagRepository.remove(feature);

    // Refresh cache
    await this.refreshCache();
  }

  /**
   * Set user feature override
   */
  async setUserOverride(
    userId: string,
    featureKey: string,
    isEnabled: boolean,
    grantedBy: string,
    reason?: string,
    expiresAt?: Date,
  ): Promise<UserFeatureOverride> {
    const feature = this.featureCache.get(featureKey);
    if (!feature) {
      throw new NotFoundException(`Feature ${featureKey} not found`);
    }

    // Check if override exists
    let override = await this.userOverrideRepository.findOne({
      where: {
        userId,
        featureFlagId: feature.flag.id,
      },
    });

    if (override) {
      // Update existing override
      override.isEnabled = isEnabled;
      override.reason = reason ?? null;
      override.grantedByUserId = grantedBy;
      override.expiresAt = expiresAt ?? null;
    } else {
      // Create new override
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

    // Clear user cache
    this.clearUserCache(userId);

    return saved;
  }

  /**
   * Remove user feature override
   */
  async removeUserOverride(userId: string, featureKey: string): Promise<void> {
    const feature = this.featureCache.get(featureKey);
    if (!feature) {
      throw new NotFoundException(`Feature ${featureKey} not found`);
    }

    await this.userOverrideRepository.delete({
      userId,
      featureFlagId: feature.flag.id,
    });

    // Clear user cache
    this.clearUserCache(userId);
  }

  /**
   * Get all overrides for a user
   */
  async getUserOverrides(userId: string): Promise<UserFeatureOverride[]> {
    return this.userOverrideRepository.find({
      where: { userId },
      relations: { featureFlag: true },
    });
  }

  /**
   * Batch update user overrides
   */
  async batchSetUserOverrides(
    userId: string,
    overrides: Record<string, boolean>,
    grantedBy: string,
    reason?: string,
  ): Promise<void> {
    for (const [featureKey, isEnabled] of Object.entries(overrides)) {
      await this.setUserOverride(userId, featureKey, isEnabled, grantedBy, reason);
    }
  }

  /**
   * Get feature statistics
   */
  async getFeatureStats(): Promise<{
    totalFeatures: number;
    activeFeatures: number;
    featuresByCategory: Record<string, number>;
    featuresByTier: Record<SubscriptionTier, number>;
  }> {
    const features = await this.getAllFeatures();

    const stats = {
      totalFeatures: features.length,
      activeFeatures: features.filter((f) => f.isActive).length,
      featuresByCategory: {} as Record<string, number>,
      featuresByTier: {
        [SubscriptionTier.FREE]: 0,
        [SubscriptionTier.BASIC]: 0,
        [SubscriptionTier.PREMIUM]: 0,
        [SubscriptionTier.ENTERPRISE]: 0,
      },
    };

    for (const feature of features) {
      // Count by category
      if (feature.category) {
        stats.featuresByCategory[feature.category] =
          (stats.featuresByCategory[feature.category] || 0) + 1;
      }

      // Count by tier
      for (const rawAccess of feature.tierAccess) {
        const access = rawAccess as { isEnabled: boolean; tier: SubscriptionTier };
        if (access.isEnabled) {
          stats.featuresByTier[access.tier]++;
        }
      }
    }

    return stats;
  }
}
