import React, { useState, useEffect } from 'react';
import { useSubscriptionStore } from '@/stores/subscriptionStore';
import {
  useFeatureAccess,
  useSubscriptionStatus,
  useUsageLimitCheck,
  useUpgradeInfo,
} from '@/hooks/useFeatureAccess';
import {
  SubscriptionTier,
  FeatureFlag,
  AddonType,
  TIER_LIMITS,
  getTierFeatures,
} from '@/config/subscription-config';
import { subscriptionApi } from '@/services/subscriptionApi';

export default function SubscriptionManagement() {
  const { subscription, setSubscription, addAddon, removeAddon } = useSubscriptionStore();
  const { tier, effectiveLimits, limitStatus, hasActiveSubscription, isTrialing } =
    useSubscriptionStatus();
  const { upgradeFeatures } = useUpgradeInfo();

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'usage' | 'addons' | 'billing'>('overview');

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      const data = await subscriptionApi.getCurrentSubscription();
      setSubscription(data);
    } catch (error) {
      console.error('Failed to load subscription:', error);
    }
  };

  const handleUpgrade = async (newTier: SubscriptionTier) => {
    setLoading(true);
    try {
      await subscriptionApi.upgradeSubscription(newTier, 'monthly');
      await loadSubscriptionData();
    } catch (error) {
      console.error('Failed to upgrade:', error);
      alert('Failed to upgrade subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;

    setLoading(true);
    try {
      await subscriptionApi.cancelSubscription();
      await loadSubscriptionData();
    } catch (error) {
      console.error('Failed to cancel:', error);
      alert('Failed to cancel subscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Subscription Management</h1>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          {(['overview', 'usage', 'addons', 'billing'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <OverviewTab
          tier={tier}
          subscription={subscription}
          isTrialing={isTrialing}
          hasActiveSubscription={hasActiveSubscription}
          onUpgrade={handleUpgrade}
          onCancel={handleCancelSubscription}
          loading={loading}
        />
      )}

      {activeTab === 'usage' && (
        <UsageTab
          tier={tier}
          effectiveLimits={effectiveLimits}
          limitStatus={limitStatus}
        />
      )}

      {activeTab === 'addons' && (
        <AddonsTab
          activeAddons={subscription?.activeAddons || []}
          onAddAddon={addAddon}
          onRemoveAddon={removeAddon}
        />
      )}

      {activeTab === 'billing' && (
        <BillingTab subscription={subscription} />
      )}
    </div>
  );
}

// Overview Tab Component
function OverviewTab({
  tier,
  subscription,
  isTrialing,
  hasActiveSubscription,
  onUpgrade,
  onCancel,
  loading,
}: any) {
  const tiers = [
    { tier: SubscriptionTier.FREE, price: 0, name: 'Free' },
    { tier: SubscriptionTier.BASIC, price: 9.99, name: 'Basic' },
    { tier: SubscriptionTier.PREMIUM, price: 29.99, name: 'Premium' },
    { tier: SubscriptionTier.ENTERPRISE, price: 99.99, name: 'Enterprise' },
  ];

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Current Plan</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold">{tier}</p>
            {isTrialing && (
              <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mt-2">
                Trial Active
              </span>
            )}
            {!hasActiveSubscription && (
              <span className="inline-block bg-red-100 text-red-800 text-xs px-2 py-1 rounded mt-2">
                Subscription Inactive
              </span>
            )}
          </div>
          {tier !== SubscriptionTier.FREE && (
            <button
              onClick={onCancel}
              disabled={loading}
              className="px-4 py-2 border border-red-300 text-red-700 rounded hover:bg-red-50 disabled:opacity-50"
            >
              Cancel Subscription
            </button>
          )}
        </div>
      </div>

      {/* Available Plans */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {tiers.map((t) => {
            const features = getTierFeatures(t.tier);
            const isCurrent = t.tier === tier;

            return (
              <div
                key={t.tier}
                className={`border rounded-lg p-6 ${
                  isCurrent ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <h3 className="text-lg font-semibold mb-2">{t.name}</h3>
                <p className="text-3xl font-bold mb-4">
                  ${t.price}
                  <span className="text-sm text-gray-500">/mo</span>
                </p>
                <ul className="space-y-2 mb-4 text-sm">
                  <li>✓ {features.length} Features</li>
                  <li>✓ {TIER_LIMITS[t.tier].maxAccounts ?? '∞'} Accounts</li>
                  <li>✓ {TIER_LIMITS[t.tier].maxTransactionsPerMonth ?? '∞'} Transactions/mo</li>
                  <li>✓ {TIER_LIMITS[t.tier].maxStorageGB}GB Storage</li>
                </ul>
                {!isCurrent && t.tier !== SubscriptionTier.FREE && (
                  <button
                    onClick={() => onUpgrade(t.tier)}
                    disabled={loading}
                    className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    {loading ? 'Processing...' : 'Upgrade'}
                  </button>
                )}
                {isCurrent && (
                  <div className="text-center text-blue-600 font-medium">Current Plan</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Usage Tab Component
function UsageTab({ tier, effectiveLimits, limitStatus }: any) {
  const metrics = [
    { key: 'maxTransactionsPerMonth', label: 'Transactions (Monthly)' },
    { key: 'maxAccounts', label: 'Accounts' },
    { key: 'maxBudgets', label: 'Budgets' },
    { key: 'maxCategories', label: 'Categories' },
    { key: 'maxStorageGB', label: 'Storage (GB)' },
    { key: 'maxApiCallsPerMonth', label: 'API Calls (Monthly)' },
    { key: 'maxReportsPerMonth', label: 'Reports (Monthly)' },
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4">Usage Statistics</h2>
      <div className="space-y-4">
        {metrics.map((metric) => {
          const status = limitStatus[metric.key];
          if (!status) return null;

          const { limit, current, percentage, exceeded } = status;

          return (
            <div key={metric.key}>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">{metric.label}</span>
                <span className="text-sm text-gray-600">
                  {current} / {limit === null ? '∞' : limit}
                </span>
              </div>
              {limit !== null && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      exceeded
                        ? 'bg-red-500'
                        : percentage && percentage > 80
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(percentage || 0, 100)}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Addons Tab Component
function AddonsTab({ activeAddons, onAddAddon, onRemoveAddon }: any) {
  const addons = [
    {
      type: AddonType.EXTRA_STORAGE,
      name: 'Extra Storage',
      description: 'Add 10GB storage',
      price: 4.99,
    },
    {
      type: AddonType.EXTRA_TRANSACTIONS,
      name: 'Extra Transactions',
      description: 'Add 1000 transactions/month',
      price: 9.99,
    },
    {
      type: AddonType.EXTRA_API_CALLS,
      name: 'Extra API Calls',
      description: 'Add 5000 API calls/month',
      price: 9.99,
    },
    {
      type: AddonType.EXTRA_USERS,
      name: 'Extra Users',
      description: 'Add 5 team members',
      price: 24.99,
    },
    {
      type: AddonType.PRIORITY_SUPPORT,
      name: 'Priority Support',
      description: '24/7 priority support',
      price: 49.99,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Active Add-ons</h2>
        {activeAddons.length === 0 ? (
          <p className="text-gray-500">No active add-ons</p>
        ) : (
          <div className="space-y-2">
            {activeAddons.map((addon: AddonType) => {
              const addonInfo = addons.find((a) => a.type === addon);
              return (
                <div key={addon} className="flex items-center justify-between p-4 border rounded">
                  <div>
                    <p className="font-medium">{addonInfo?.name}</p>
                    <p className="text-sm text-gray-500">{addonInfo?.description}</p>
                  </div>
                  <button
                    onClick={() => onRemoveAddon(addon)}
                    className="px-4 py-2 text-red-600 border border-red-300 rounded hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Available Add-ons</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addons.map((addon) => {
            const isActive = activeAddons.includes(addon.type);

            return (
              <div key={addon.type} className="border rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-2">{addon.name}</h3>
                <p className="text-gray-600 mb-4">{addon.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold">${addon.price}/mo</span>
                  {!isActive && (
                    <button
                      onClick={() => onAddAddon(addon.type)}
                      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Add
                    </button>
                  )}
                  {isActive && (
                    <span className="text-green-600 font-medium">Active</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Billing Tab Component
function BillingTab({ subscription }: any) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4">Billing Information</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Billing Cycle</label>
          <p className="mt-1">{subscription?.billingCycle || 'N/A'}</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Current Price</label>
          <p className="mt-1">${subscription?.price || 0}/month</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Next Billing Date</label>
          <p className="mt-1">
            {subscription?.endDate
              ? new Date(subscription.endDate).toLocaleDateString()
              : 'N/A'}
          </p>
        </div>
      </div>
    </div>
  );
}
