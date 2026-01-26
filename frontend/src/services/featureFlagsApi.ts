import api from './api';
import { SubscriptionTier } from '@/config/subscription-config';

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description?: string;
  category?: string;
  isActive: boolean;
  isSystem: boolean;
  metadata?: Record<string, any>;
  tierAccess: TierFeatureAccess[];
  createdAt: string;
  updatedAt: string;
}

export interface TierFeatureAccess {
  id: string;
  featureFlagId: string;
  tier: SubscriptionTier;
  isEnabled: boolean;
  restrictions?: Record<string, any>;
}

export interface UserFeatureOverride {
  id: string;
  userId: string;
  featureFlagId: string;
  isEnabled: boolean;
  reason?: string;
  grantedBy?: string;
  expiresAt?: string;
  featureFlag?: FeatureFlag;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureStats {
  totalFeatures: number;
  activeFeatures: number;
  featuresByCategory: Record<string, number>;
  featuresByTier: Record<SubscriptionTier, number>;
}

export interface CreateFeatureFlagDto {
  key: string;
  name: string;
  description?: string;
  category?: string;
  tiers: SubscriptionTier[];
}

export interface UpdateFeatureFlagDto {
  name?: string;
  description?: string;
  category?: string;
  isActive?: boolean;
  tiers?: SubscriptionTier[];
}

export interface SetUserOverrideDto {
  featureKey: string;
  isEnabled: boolean;
  reason?: string;
  expiresAt?: string;
}

export interface BatchUserOverrideDto {
  overrides: Record<string, boolean>;
  reason?: string;
}

class FeatureFlagsApi {
  // Feature Flag Management
  async getAllFeatures(): Promise<FeatureFlag[]> {
    const response = await api.get('/admin/feature-flags');
    return response.data;
  }

  async getFeatureStats(): Promise<FeatureStats> {
    const response = await api.get('/admin/feature-flags/stats');
    return response.data;
  }

  async getCategories(): Promise<string[]> {
    const response = await api.get('/admin/feature-flags/categories');
    return response.data;
  }

  async getFeaturesByCategory(category: string): Promise<FeatureFlag[]> {
    const response = await api.get(`/admin/feature-flags/category/${category}`);
    return response.data;
  }

  async createFeature(data: CreateFeatureFlagDto): Promise<FeatureFlag> {
    const response = await api.post('/admin/feature-flags', data);
    return response.data;
  }

  async updateFeature(id: string, data: UpdateFeatureFlagDto): Promise<FeatureFlag> {
    const response = await api.patch(`/admin/feature-flags/${id}`, data);
    return response.data;
  }

  async deleteFeature(id: string): Promise<void> {
    await api.delete(`/admin/feature-flags/${id}`);
  }

  async refreshCache(): Promise<void> {
    await api.post('/admin/feature-flags/refresh-cache');
  }

  // User Override Management
  async getUserOverrides(userId: string): Promise<UserFeatureOverride[]> {
    const response = await api.get(`/admin/feature-flags/user/${userId}/overrides`);
    return response.data;
  }

  async getUserFeatures(userId: string): Promise<string[]> {
    const response = await api.get(`/admin/feature-flags/user/${userId}/features`);
    return response.data;
  }

  async setUserOverride(
    userId: string,
    data: SetUserOverrideDto
  ): Promise<UserFeatureOverride> {
    const response = await api.post(
      `/admin/feature-flags/user/${userId}/override`,
      data
    );
    return response.data;
  }

  async batchSetUserOverrides(
    userId: string,
    data: BatchUserOverrideDto
  ): Promise<void> {
    await api.post(`/admin/feature-flags/user/${userId}/batch-override`, data);
  }

  async removeUserOverride(userId: string, featureKey: string): Promise<void> {
    await api.delete(`/admin/feature-flags/user/${userId}/override/${featureKey}`);
  }

  async clearUserCache(userId: string): Promise<void> {
    await api.post(`/admin/feature-flags/user/${userId}/clear-cache`);
  }

  // Feature Access Checks
  async checkFeatureAccess(
    userId: string,
    featureKey: string
  ): Promise<{ userId: string; featureKey: string; hasAccess: boolean }> {
    const response = await api.get(
      `/admin/feature-flags/check/${userId}/${featureKey}`
    );
    return response.data;
  }

  async batchCheckFeatureAccess(
    userId: string,
    featureKeys: string[]
  ): Promise<{ userId: string; results: Record<string, boolean> }> {
    const response = await api.post(
      `/admin/feature-flags/check/${userId}/batch`,
      { featureKeys }
    );
    return response.data;
  }
}

export default new FeatureFlagsApi();
