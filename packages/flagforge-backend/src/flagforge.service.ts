import { Injectable, Inject, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';

interface FeatureCacheEntry {
  flag: any;
  tiers: string[];
  lastUpdated: Date;
}

interface FlagForgeOptions {
  apiPath?: string;
  cacheTtl?: number;
}

@Injectable()
export class FlagForgeService {
  private readonly logger = new Logger(FlagForgeService.name);
  private featureCache: Map<string, FeatureCacheEntry> = new Map();
  private userOverrideCache: Map<string, Map<string, boolean>> = new Map();
  private cacheInitialized = false;
  private readonly cacheTtl: number;

  constructor(
    @Inject('FLAGFORGE_OPTIONS')
    private readonly options: FlagForgeOptions,
    @Inject('FLAGFORGE_FEATURE_REPOSITORY')
    private featureFlagRepository: Repository<any>,
    @Inject('FLAGFORGE_TIER_ACCESS_REPOSITORY')
    private tierAccessRepository: Repository<any>,
    @Inject('FLAGFORGE_USER_OVERRIDE_REPOSITORY')
    private userOverrideRepository: Repository<any>,
    @Inject('FLAGFORGE_USER_REPOSITORY')
    private userRepository: Repository<any>,
  ) {
    this.cacheTtl = options.cacheTtl || 300000;
    this.initializeCache();
  }

  private async initializeCache() {
    try {
      await this.refreshCache();
      this.cacheInitialized = true;
      this.logger.log('FlagForge cache initialized');
    } catch (error) {
      this.logger.error('Failed to initialize FlagForge cache', error);
    }
  }

  async refreshCache(): Promise<void> {
    const features = await this.featureFlagRepository.find({
      where: { isActive: true },
      relations: { tierAccess: true },
    });

    this.featureCache.clear();

    for (const feature of features) {
      const tiers = feature.tierAccess
        .filter((access: any) => access.isEnabled)
        .map((access: any) => access.tier);

      this.featureCache.set(feature.key, {
        flag: feature,
        tiers,
        lastUpdated: new Date(),
      });
    }

    this.logger.log(`FlagForge cache refreshed: ${features.length} flags loaded`);
  }

  async hasFeature(userId: string, featureKey: string): Promise<boolean> {
    if (!this.cacheInitialized) {
      await this.initializeCache();
    }

    const override = await this.getUserOverride(userId, featureKey);
    if (override !== null) {
      return override;
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, subscriptionTier: true },
    });

    if (!user) {
      return false;
    }

    const featureEntry = this.featureCache.get(featureKey);
    if (!featureEntry) {
      return false;
    }

    return featureEntry.tiers.includes(user.subscriptionTier);
  }

  async getFlagsForUser(userId: string): Promise<Record<string, boolean>> {
    if (!this.cacheInitialized) {
      await this.initializeCache();
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, subscriptionTier: true },
    });

    if (!user) {
      return {};
    }

    const flags: Record<string, boolean> = {};

    for (const [key, entry] of this.featureCache.entries()) {
      const hasTierAccess = entry.tiers.includes(user.subscriptionTier);
      const override = await this.getUserOverride(userId, key);

      if (override !== null) {
        flags[key] = override;
      } else {
        flags[key] = hasTierAccess;
      }
    }

    return flags;
  }

  async getEnabledFlagsForUser(userId: string): Promise<string[]> {
    const allFlags = await this.getFlagsForUser(userId);
    return Object.entries(allFlags)
      .filter(([, enabled]) => enabled)
      .map(([key]) => key);
  }

  private async getUserOverride(userId: string, featureKey: string): Promise<boolean | null> {
    const userCache = this.userOverrideCache.get(userId);
    if (userCache && userCache.has(featureKey)) {
      return userCache.get(featureKey)!;
    }

    const feature = this.featureCache.get(featureKey);
    if (!feature) return null;

    const override = await this.userOverrideRepository.findOne({
      where: {
        userId,
        featureFlagId: feature.flag.id,
      },
    });

    if (!override) return null;

    if (override.expiresAt && override.expiresAt < new Date()) {
      return null;
    }

    if (!this.userOverrideCache.has(userId)) {
      this.userOverrideCache.set(userId, new Map());
    }
    this.userOverrideCache.get(userId)!.set(featureKey, override.isEnabled);

    return override.isEnabled;
  }

  clearUserCache(userId: string): void {
    this.userOverrideCache.delete(userId);
  }
}
