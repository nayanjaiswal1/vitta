import { SubscriptionTier, FeatureFlag } from '@/types/settings.types';
import { FEATURE_ACCESS } from '@/config/subscription-config';
import type { AdminUser as User } from '@/types/auth.types';
import { TIER_CONFIG } from '../config/constants';

interface SubscriptionsTabProps {
  users: User[];
}

export const SubscriptionsTab = ({ users }: SubscriptionsTabProps) => {
  return (
    <div className="space-y-4">
      <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
        <p className="text-sm text-primary">Manage user subscriptions and tier assignments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.values(SubscriptionTier).map((tier) => {
          const tierConfig = TIER_CONFIG[tier];
          const TierIcon = tierConfig.icon;
          const count = users.filter((u: User) => u.subscriptionTier === tier).length;
          const featureCount = FEATURE_ACCESS
            ? Object.values(FeatureFlag).filter((f) => FEATURE_ACCESS[f]?.includes(tier)).length
            : 0;

          return (
            <div key={tier} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className={`p-2 rounded-lg ${tierConfig.color}`}>
                  <TierIcon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">{tier}</h3>
              </div>
              <p className="text-2xl font-semibold text-foreground mb-1">{count}</p>
              <p className="text-xs text-muted-foreground mb-3">Active Users</p>
              <div className="pt-3 border-t border-border">
                <p className="text-xs text-muted-foreground">{featureCount} features</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
